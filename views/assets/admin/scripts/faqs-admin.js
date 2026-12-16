import FaqService from "../../_common/FaqService.js";
import { criarToast } from "../../_common/Toast.js";

const toast = criarToast();

const $ = (seletor) => document.querySelector(seletor);

// Só administradores entram aqui; o backend valida de novo em cada chamada
function irParaLogin() {
    ["token", "usersId", "photo", "isAdmin", "userType"].forEach(chave => localStorage.removeItem(chave));
    location.href = "login.html";
}

let service = null;
try {
    service = new FaqService();
} catch (error) {
    irParaLogin();
}

let faqs = [];
let categorias = [];
let faqEmEdicao = null; // null = criando uma FAQ nova
let categoriaEmEdicao = null; // null = criando uma categoria nova

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
}

const estaAtiva = (faq) => Number(faq.active) === 1;

// Token expirado/inválido ou conta que não é admin
function tratarErro(error, mensagemPadrao) {
    console.error(mensagemPadrao, error);

    if (error.code === 401) {
        irParaLogin();
        return;
    }

    toast.show("error", error.message || mensagemPadrao);
}

// ── Tabela ──────────────────────────────────────────────────────────────────

function mostrarLinhaUnica(texto) {
    $("#tbodyFaqs").innerHTML = `<tr><td colspan="4" class="muted">${escapeHTML(texto)}</td></tr>`;
}

function renderizarEstatisticas() {
    const ativas = faqs.filter(estaAtiva).length;
    $("#statTotal").textContent = faqs.length;
    $("#statAtivas").textContent = ativas;
    $("#statInativas").textContent = faqs.length - ativas;
}

function renderizarTabela() {
    const termo = $("#busca").value.toLowerCase().trim();
    const filtradas = faqs.filter(f =>
        String(f.question ?? "").toLowerCase().includes(termo) ||
        String(f.answer ?? "").toLowerCase().includes(termo) ||
        String(f.category_name ?? "").toLowerCase().includes(termo)
    );

    if (faqs.length === 0) {
        mostrarLinhaUnica("Nenhuma FAQ cadastrada ainda. Clique em \"Nova FAQ\" para começar.");
        return;
    }

    if (filtradas.length === 0) {
        mostrarLinhaUnica("Nenhuma FAQ encontrada para essa busca.");
        return;
    }

    $("#tbodyFaqs").innerHTML = filtradas.map(f => {
        const ativa = estaAtiva(f);
        return `
        <tr>
            <td class="faq-celula">
                <div class="faq-pergunta">${escapeHTML(f.question)}</div>
                <div class="faq-resposta">${escapeHTML(f.answer)}</div>
            </td>
            <td>${escapeHTML(f.category_name || "—")}</td>
            <td><span class="tag ${ativa ? "tag--ativo" : "tag--inativo"}">${ativa ? "Ativa" : "Inativa"}</span></td>
            <td>
                <div class="table-acoes">
                    <button type="button" class="btn-tabela" data-acao="editar" data-faq-id="${Number(f.id)}">Editar</button>
                    <button type="button" class="btn-tabela ${ativa ? "btn-tabela--perigo" : ""}"
                            data-acao="alternar" data-faq-id="${Number(f.id)}">
                        ${ativa ? "Desativar" : "Ativar"}
                    </button>
                </div>
            </td>
        </tr>`;
    }).join("");
}

// ── Categorias ──────────────────────────────────────────────────────────────

function renderizarCategorias() {
    if (categorias.length === 0) {
        $("#tbodyCategorias").innerHTML = `<tr><td colspan="4" class="muted">Nenhuma categoria cadastrada. Crie uma para poder cadastrar FAQs.</td></tr>`;
        return;
    }

    $("#tbodyCategorias").innerHTML = categorias.map(c => {
        const ativa = Number(c.active) === 1;
        const total = faqs.filter(f => Number(f.faqs_categories_id) === Number(c.id)).length;
        return `
        <tr>
            <td><strong>${escapeHTML(c.name)}</strong></td>
            <td>${total}</td>
            <td><span class="tag ${ativa ? "tag--ativo" : "tag--inativo"}">${ativa ? "Ativa" : "Inativa"}</span></td>
            <td>
                <div class="table-acoes">
                    <button type="button" class="btn-tabela" data-acao="editar-categoria" data-categoria-id="${Number(c.id)}">Renomear</button>
                    <button type="button" class="btn-tabela ${ativa ? "btn-tabela--perigo" : ""}"
                            data-acao="alternar-categoria" data-categoria-id="${Number(c.id)}">
                        ${ativa ? "Desativar" : "Ativar"}
                    </button>
                </div>
            </td>
        </tr>`;
    }).join("");
}

function abrirModalCategoria(categoria = null) {
    categoriaEmEdicao = categoria;

    $("#modalCategoriaTitulo").textContent = categoria ? "Renomear categoria" : "Nova categoria";
    $("#categoriaNome").value = categoria?.name ?? "";

    $("#modalCategoria").hidden = false;
    $("#categoriaNome").focus();
}

function fecharModalCategoria() {
    $("#modalCategoria").hidden = true;
    categoriaEmEdicao = null;
}

async function salvarCategoria(event) {
    event.preventDefault();

    const name = $("#categoriaNome").value.trim();

    if (!name) {
        toast.show("warning", "Informe o nome da categoria.");
        return;
    }

    const botao = $("#btnSalvarCategoria");
    botao.disabled = true;

    try {
        if (categoriaEmEdicao) {
            await service.updateCategory(categoriaEmEdicao.id, { name });
            toast.show("success", "Categoria atualizada com sucesso.");
        } else {
            await service.createCategory({ name });
            toast.show("success", "Categoria cadastrada com sucesso.");
        }

        fecharModalCategoria();
        await carregarDados();
    } catch (error) {
        tratarErro(error, "Erro ao salvar categoria");
    } finally {
        botao.disabled = false;
    }
}

async function alternarStatusCategoria(botao) {
    const categoria = categorias.find(c => Number(c.id) === Number(botao.dataset.categoriaId));
    if (!categoria) return;

    const ativar = Number(categoria.active) !== 1;
    const pergunta = ativar
        ? `Reativar a categoria "${categoria.name}"? As FAQs ativas dela voltarão à página inicial.`
        : `Desativar a categoria "${categoria.name}"? As FAQs dela deixarão de aparecer na página inicial.`;

    if (!window.confirm(pergunta)) return;

    botao.disabled = true;

    try {
        await service.updateCategory(categoria.id, { name: categoria.name, active: ativar });
        categoria.active = ativar ? 1 : 0;
        toast.show("success", ativar ? "Categoria ativada." : "Categoria desativada.");
        renderizarCategorias();
    } catch (error) {
        tratarErro(error, "Erro ao alterar status da categoria");
        botao.disabled = false;
    }
}

async function carregarDados() {
    if (!service) return;
    mostrarLinhaUnica("Carregando FAQs...");

    try {
        [faqs, categorias] = await Promise.all([service.listFaqs(), service.listCategories()]);
    } catch (error) {
        mostrarLinhaUnica("Não foi possível carregar as FAQs.");
        tratarErro(error, "Erro ao carregar FAQs");
        return;
    }

    renderizarEstatisticas();
    renderizarTabela();
    renderizarCategorias();
}

// ── Modal de criar/editar ───────────────────────────────────────────────────

function atualizarContadores() {
    for (const [campo, contador] of [["#faqPergunta", "#contaPergunta"], ["#faqResposta", "#contaResposta"]]) {
        const tamanho = $(campo).value.length;
        const max = Number($(campo).maxLength);
        $(contador).textContent = tamanho;
        $(contador).parentElement.classList.toggle("char-count--limite", tamanho >= max);
    }
}

function preencherCategorias(categoriaSelecionada) {
    const ativas = categorias.filter(c => Number(c.active) === 1);
    const select = $("#faqCategoria");

    if (ativas.length === 0) {
        select.innerHTML = `<option value="">Nenhuma categoria ativa cadastrada</option>`;
        return;
    }

    select.innerHTML = `<option value="">Selecione uma categoria</option>` + ativas
        .map(c => `<option value="${Number(c.id)}">${escapeHTML(c.name)}</option>`)
        .join("");

    select.value = categoriaSelecionada ? String(categoriaSelecionada) : "";
}

function abrirModal(faq = null) {
    if (!categorias.some(c => Number(c.active) === 1)) {
        toast.show("warning", "Cadastre uma categoria ativa antes de criar FAQs.");
        return;
    }

    faqEmEdicao = faq;

    $("#modalFaqTitulo").textContent = faq ? "Editar FAQ" : "Nova FAQ";
    preencherCategorias(faq?.faqs_categories_id);
    $("#faqPergunta").value = faq?.question ?? "";
    $("#faqResposta").value = faq?.answer ?? "";
    atualizarContadores();

    $("#modalFaq").hidden = false;
    $("#faqCategoria").focus();
}

function fecharModal() {
    $("#modalFaq").hidden = true;
    faqEmEdicao = null;
}

async function salvarFaq(event) {
    event.preventDefault();

    const categoryId = Number($("#faqCategoria").value);
    const question = $("#faqPergunta").value.trim();
    const answer = $("#faqResposta").value.trim();

    if (!categoryId || !question || !answer) {
        toast.show("warning", "Preencha categoria, pergunta e resposta.");
        return;
    }

    const botao = $("#btnSalvarFaq");
    botao.disabled = true;

    try {
        if (faqEmEdicao) {
            await service.updateFaq(faqEmEdicao.id, { categoryId, question, answer });
            toast.show("success", "FAQ atualizada com sucesso.");
        } else {
            await service.createFaq({ categoryId, question, answer });
            toast.show("success", "FAQ cadastrada com sucesso.");
        }

        fecharModal();
        await carregarDados();
    } catch (error) {
        tratarErro(error, "Erro ao salvar FAQ");
    } finally {
        botao.disabled = false;
    }
}

// ── Ativar / desativar ──────────────────────────────────────────────────────

async function alternarStatus(botao) {
    const faq = faqs.find(f => Number(f.id) === Number(botao.dataset.faqId));
    if (!faq) return;

    const ativar = !estaAtiva(faq);
    const pergunta = ativar
        ? "Reativar esta FAQ? Ela voltará a aparecer na página inicial."
        : "Desativar esta FAQ? Ela deixará de aparecer na página inicial.";

    if (!window.confirm(pergunta)) return;

    botao.disabled = true;

    try {
        await service.updateFaq(faq.id, {
            categoryId: Number(faq.faqs_categories_id),
            question: faq.question,
            answer: faq.answer,
            active: ativar
        });
        faq.active = ativar ? 1 : 0;
        toast.show("success", ativar ? "FAQ ativada." : "FAQ desativada.");
        renderizarEstatisticas();
        renderizarTabela();
    } catch (error) {
        tratarErro(error, "Erro ao alterar status da FAQ");
        botao.disabled = false;
    }
}

// ── Eventos ─────────────────────────────────────────────────────────────────

$("#btnNovaFaq").addEventListener("click", () => abrirModal());
$("#btnNovaCategoria").addEventListener("click", () => abrirModalCategoria());
$("#formCategoria").addEventListener("submit", salvarCategoria);

$("#modalCategoria").addEventListener("click", (event) => {
    if (event.target.closest("[data-fechar]")) fecharModalCategoria();
});

$("#tbodyCategorias").addEventListener("click", (event) => {
    const botao = event.target.closest("[data-acao]");
    if (!botao) return;

    if (botao.dataset.acao === "editar-categoria") {
        const categoria = categorias.find(c => Number(c.id) === Number(botao.dataset.categoriaId));
        if (categoria) abrirModalCategoria(categoria);
    } else if (botao.dataset.acao === "alternar-categoria") {
        alternarStatusCategoria(botao);
    }
});
$("#busca").addEventListener("input", renderizarTabela);
$("#formFaq").addEventListener("submit", salvarFaq);
$("#faqPergunta").addEventListener("input", atualizarContadores);
$("#faqResposta").addEventListener("input", atualizarContadores);

$("#modalFaq").addEventListener("click", (event) => {
    if (event.target.closest("[data-fechar]")) fecharModal();
});

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!$("#modalFaq").hidden) fecharModal();
    if (!$("#modalCategoria").hidden) fecharModalCategoria();
});

$("#tbodyFaqs").addEventListener("click", (event) => {
    const botao = event.target.closest("[data-acao]");
    if (!botao) return;

    if (botao.dataset.acao === "editar") {
        const faq = faqs.find(f => Number(f.id) === Number(botao.dataset.faqId));
        if (faq) abrirModal(faq);
    } else if (botao.dataset.acao === "alternar") {
        alternarStatus(botao);
    }
});

carregarDados();
