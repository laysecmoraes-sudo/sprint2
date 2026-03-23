var _a;
/**
 * REQUISITO: Registro de Vendas (Encapsulamento e Membros Estáticos)
 */
class Venda {
    constructor(produto) {
        // Requisito: Atributos Privados
        this._itens = [];
        this._valorTotalVenda = 0;
        this.adicionarItem(produto);
        this.fecharPedido();
    }
    adicionarItem(produto) {
        this._itens.push(produto);
        this._valorTotalVenda += produto.calcularPrecoFinal();
    }
    fecharPedido() {
        Venda._faturamentoTotal += this._valorTotalVenda;
    }
    // Requisito: Getter Estático para ler faturamento do dia
    static get faturamentoDoDia() {
        return Venda._faturamentoTotal;
    }
    // Método estático para zerar o caixa (Diferencial para o Dono)
    static zerarCaixa() {
        Venda._faturamentoTotal = 0;
    }
}
// Requisito: Atributo Estático para faturamento global
Venda._faturamentoTotal = 0;
/**
 * REQUISITO: Gestão de Produtos (Herança e Modificadores de Acesso)
 */
class Produto {
    constructor(id, nome, precoBase, imagem, descricao) {
        this.id = id;
        this.nome = nome;
        this.precoBase = precoBase;
        this.imagem = imagem;
        this.descricao = descricao;
    }
    gerarHTML() {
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
    calcularPrecoFinal() {
        return this.precoBase; // Lanches sem taxas extras
    }
}
class Bebida extends Produto {
    constructor(id, nome, preco, img, desc, _isAlcoolica // Privado
    ) {
        super(id, nome, preco, img, desc);
        this._isAlcoolica = _isAlcoolica;
    }
    calcularPrecoFinal() {
        // Requisito: Taxa de licenciamento para bebidas alcoólicas
        const taxa = this._isAlcoolica ? 5.00 : 0;
        return this.precoBase + taxa;
    }
}
/**
 * CLASSE GERENCIADORA (Logística e LocalStorage)
 */
class GerenciadorCardapio {
    constructor(containerId) {
        this.chaveStorage = "@CardapioDigital:v2";
        this.produtos = [];
        this.container = document.getElementById(containerId);
        this.produtos = this.carregarDoStorage();
        this.renderizar();
    }
    adicionarProduto(nome, preco, imagem, descricao, categoria, isAlcoolica) {
        const novoId = Date.now();
        const novoItem = categoria === "bebida"
            ? new Bebida(novoId, nome, preco, imagem, descricao, isAlcoolica)
            : new Lanche(novoId, nome, preco, imagem, descricao);
        this.produtos.push(novoItem);
        this.salvarNoStorage();
        this.renderizar();
    }
    removerProduto(id) {
        this.produtos = this.produtos.filter(p => p.id !== id);
        this.salvarNoStorage();
        this.renderizar();
    }
    salvarNoStorage() {
        localStorage.setItem(this.chaveStorage, JSON.stringify(this.produtos));
    }
    carregarDoStorage() {
        const dados = localStorage.getItem(this.chaveStorage);
        if (!dados)
            return [];
        return JSON.parse(dados).map((p) => {
            return p._isAlcoolica !== undefined
                ? new Bebida(p.id, p.nome, p.precoBase, p.imagem, p.descricao, p._isAlcoolica)
                : new Lanche(p.id, p.nome, p.precoBase, p.imagem, p.descricao);
        });
    }
    renderizar() {
        if (!this.container)
            return;
        this.container.innerHTML = this.produtos.map(p => p.gerarHTML()).join("");
        this.atualizarInterfaceAdmin();
    }
    atualizarInterfaceAdmin() {
        const el = document.getElementById("faturamento-total");
        if (el)
            el.innerText = `Faturamento Total: R$ ${Venda.faturamentoDoDia.toFixed(2)}`;
    }
}
// INICIALIZAÇÃO E EVENTOS
const meuCardapio = new GerenciadorCardapio("container-cardapio");
// Função para o botão do card
window.registrarVenda = (id) => {
    const prod = meuCardapio.produtos.find(p => p.id === id);
    if (prod) {
        new Venda(prod);
        meuCardapio.renderizar();
    }
};
// Listener do Formulário
(_a = document.getElementById("form-produto")) === null || _a === void 0 ? void 0 : _a.addEventListener("submit", (e) => {
    var _a;
    e.preventDefault();
    const nome = document.getElementById("nome").value;
    const preco = parseFloat(document.getElementById("preco").value);
    const desc = document.getElementById("descricao").value;
    const cat = document.getElementById("categoria").value;
    const alcool = document.getElementById("isAlcoolica").checked;
    const arquivo = (_a = document.getElementById("imagem").files) === null || _a === void 0 ? void 0 : _a[0];
    if (arquivo) {
        const leitor = new FileReader();
        leitor.readAsDataURL(arquivo);
        leitor.onload = (event) => {
            var _a;
            const img = new Image();
            img.src = (_a = event.target) === null || _a === void 0 ? void 0 : _a.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = 300;
                canvas.height = img.height * (300 / img.width);
                ctx === null || ctx === void 0 ? void 0 : ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const base64 = canvas.toDataURL('image/jpeg', 0.7);
                meuCardapio.adicionarProduto(nome, preco, base64, desc, cat, alcool);
                e.target.reset();
            };
        };
    }
});
