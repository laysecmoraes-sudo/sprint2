/**
 * REQUISITO: Interface (Contrato de Dados)
 */
interface IProduto {
    readonly id: number; // Requisito: readonly
    nome: string;
    precoBase: number;
    imagem: string;
    descricao: string;
    calcularPrecoFinal(): number; // Polimorfismo
}

/**
 * REQUISITO: Registro de Vendas (Encapsulamento e Membros Estáticos)
 */
class Venda {
    // Requisito: Atributo Estático para faturamento global
    private static _faturamentoTotal: number = 0;
    
    // Requisito: Atributos Privados
    private _itens: IProduto[] = [];
    private _valorTotalVenda: number = 0;

    constructor(produto: IProduto) {
        this.adicionarItem(produto);
        this.fecharPedido();
    }

    private adicionarItem(produto: IProduto): void {
        this._itens.push(produto);
        this._valorTotalVenda += produto.calcularPrecoFinal();
    }

    private fecharPedido(): void {
        Venda._faturamentoTotal += this._valorTotalVenda;
    }

    // Requisito: Getter Estático para ler faturamento do dia
    public static get faturamentoDoDia(): number {
        return Venda._faturamentoTotal;
    }

    // Método estático para zerar o caixa (Diferencial para o Dono)
    public static zerarCaixa(): void {
        Venda._faturamentoTotal = 0;
    }
}

/**
 * REQUISITO: Gestão de Produtos (Herança e Modificadores de Acesso)
 */
abstract class Produto implements IProduto {
    constructor(
        public readonly id: number,
        public nome: string,
        public precoBase: number,
        public imagem: string,
        public descricao: string
    ) {}

    // Método abstrato: obriga os filhos a calcularem seus preços
    abstract calcularPrecoFinal(): number;

    public gerarHTML(): string {
        return `
            <div class="card-produto">
                <img src="${this.imagem}" alt="${this.nome}">
                <div class="card-body">
                    <h3>${this.nome}</h3>
                    <p>${this.descricao}</p>
                    <span class="preco">R$ ${this.calcularPrecoFinal().toFixed(2)}</span>
                    <div class="acoes">
                        <button class="btn-venda" onclick="registrarVenda(${this.id})">💰 Vender</button>
                        <button class="btn-remover" onclick="meuCardapio.removerProduto(${this.id})">🗑️</button>
                    </div>
                </div>
            </div>
        `;
    }
}

/**
 * REQUISITO: Polimorfismo e Categorias
 */
class Lanche extends Produto {
    calcularPrecoFinal(): number {
        return this.precoBase; // Lanches sem taxas extras
    }
}

class Bebida extends Produto {
    constructor(
        id: number, nome: string, preco: number, img: string, desc: string,
        private _isAlcoolica: boolean // Privado
    ) {
        super(id, nome, preco, img, desc);
    }

    calcularPrecoFinal(): number {
        // Requisito: Taxa de licenciamento para bebidas alcoólicas
        const taxa = this._isAlcoolica ? 5.00 : 0;
        return this.precoBase + taxa;
    }
}

/**
 * CLASSE GERENCIADORA (Logística e LocalStorage)
 */
class GerenciadorCardapio {
    private container: HTMLElement | null;
    private chaveStorage: string = "@CardapioDigital:v2";
    public produtos: Produto[] = [];

    constructor(containerId: string) {
        this.container = document.getElementById(containerId);
        this.produtos = this.carregarDoStorage();
        this.renderizar();
    }

    adicionarProduto(nome: string, preco: number, imagem: string, descricao: string, categoria: string, isAlcoolica: boolean) {
        const novoId = Date.now();
        const novoItem = categoria === "bebida" 
            ? new Bebida(novoId, nome, preco, imagem, descricao, isAlcoolica)
            : new Lanche(novoId, nome, preco, imagem, descricao);
        
        this.produtos.push(novoItem);
        this.salvarNoStorage();
        this.renderizar();
    }

    removerProduto(id: number) {
        this.produtos = this.produtos.filter(p => p.id !== id);
        this.salvarNoStorage();
        this.renderizar();
    }

    private salvarNoStorage() {
        localStorage.setItem(this.chaveStorage, JSON.stringify(this.produtos));
    }

    private carregarDoStorage(): Produto[] {
        const dados = localStorage.getItem(this.chaveStorage);
        if (!dados) return [];
        return JSON.parse(dados).map((p: any) => {
            return p._isAlcoolica !== undefined 
                ? new Bebida(p.id, p.nome, p.precoBase, p.imagem, p.descricao, p._isAlcoolica)
                : new Lanche(p.id, p.nome, p.precoBase, p.imagem, p.descricao);
        });
    }

    public renderizar() {
        if (!this.container) return;
        this.container.innerHTML = this.produtos.map(p => p.gerarHTML()).join("");
        this.atualizarInterfaceAdmin();
    }

    private atualizarInterfaceAdmin() {
        const el = document.getElementById("faturamento-total");
        if (el) el.innerText = `Faturamento Total: R$ ${Venda.faturamentoDoDia.toFixed(2)}`;
    }
}

// INICIALIZAÇÃO E EVENTOS
const meuCardapio = new GerenciadorCardapio("container-cardapio");

// Função para o botão do card
(window as any).registrarVenda = (id: number) => {
    const prod = meuCardapio.produtos.find(p => p.id === id);
    if (prod) {
        new Venda(prod);
        meuCardapio.renderizar();
    }
};

// Listener do Formulário
document.getElementById("form-produto")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = (document.getElementById("nome") as HTMLInputElement).value;
    const preco = parseFloat((document.getElementById("preco") as HTMLInputElement).value);
    const desc = (document.getElementById("descricao") as HTMLTextAreaElement).value;
    const cat = (document.getElementById("categoria") as HTMLSelectElement).value;
    const alcool = (document.getElementById("isAlcoolica") as HTMLInputElement).checked;
    const arquivo = (document.getElementById("imagem") as HTMLInputElement).files?.[0];

    if (arquivo) {
        const leitor = new FileReader();
        leitor.readAsDataURL(arquivo);
        leitor.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = 300; 
                canvas.height = img.height * (300 / img.width);
                ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
                const base64 = canvas.toDataURL('image/jpeg', 0.7);
                
                meuCardapio.adicionarProduto(nome, preco, base64, desc, cat, alcool);
                (e.target as HTMLFormElement).reset();
            };
        };
    }
});