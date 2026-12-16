import AdminService from "../../_common/AdminService.js";
import { criarToast } from "../../_common/Toast.js";

const toast = criarToast();

const parametros = new URLSearchParams(window.location.search);
if (parametros.get("adminCreated") === "1") {
    toast.show("success", "Novo administrador cadastrado com sucesso.");
    window.history.replaceState({}, document.title, window.location.pathname);
}

const $ = (seletor) => document.querySelector(seletor);

// Só administradores entram aqui; o backend valida de novo em cada chamada
function irParaLogin() {
    ["token", "usersId", "photo", "isAdmin", "userType"].forEach(chave => localStorage.removeItem(chave));
    location.href = "login.html";
}

if (!localStorage.getItem("token")) {
    irParaLogin();
}

let service;
try {
    service = new AdminService();
} catch (error) {
    irParaLogin();
    service = null;
}
let usuarios = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
}

// "2025-01-15 10:30:00" -> "15/01/2025"; sem data na API, mostra "—"
function formatarData(valor) {
    const [ano, mes, dia] = String(valor ?? "").slice(0, 10).split("-");
    return ano && mes && dia ? `${dia}/${mes}/${ano}` : "—";
}

const estaAtivo = (u) => u.active === null || u.active === undefined || Number(u.active) === 1;

function mostrarLinhaUnica(texto) {
    $("#tbodyUsers").innerHTML = `<tr><td colspan="8" class="muted">${escapeHTML(texto)}</td></tr>`;
}

function renderizarEstatisticas() {
    $("#statUsers").textContent = usuarios.length;
    $("#statAtivos").textContent = usuarios.filter(estaAtivo).length;
    $("#statFazendas").textContent = new Set(
        usuarios.map(u => (u.farm || "").trim().toLowerCase()).filter(Boolean)
    ).size;
    $("#statOvelhas").textContent = usuarios.reduce((soma, u) => soma + Number(u.sheeps_count || 0), 0);
}

function renderizarTabela() {
    const termo = $("#busca").value.toLowerCase().trim();
    const filtrados = usuarios.filter(u =>
        String(u.name ?? "").toLowerCase().includes(termo) ||
        String(u.email ?? "").toLowerCase().includes(termo) ||
        String(u.farm ?? "").toLowerCase().includes(termo)
    );

    if (usuarios.length === 0) {
        mostrarLinhaUnica("Nenhum usuário cadastrado.");
        return;
    }

    if (filtrados.length === 0) {
        mostrarLinhaUnica("Nenhum usuário encontrado para essa busca.");
        return;
    }

    $("#tbodyUsers").innerHTML = filtrados.map(u => {
        const ativo = estaAtivo(u);
        return `
        <tr>
            <td><strong>${escapeHTML(u.name)}</strong></td>
            <td>${escapeHTML(u.email)}</td>
            <td>${escapeHTML(u.farm || "—")}</td>
            <td>${Number(u.flocks_count || 0)}</td>
            <td>${Number(u.sheeps_count || 0)}</td>
            <td><span class="tag ${ativo ? "tag--ativo" : "tag--inativo"}">${ativo ? "Ativo" : "Inativo"}</span></td>
            <td>${escapeHTML(formatarData(u.created_at))}</td>
            <td>
                <button type="button" class="btn-tabela ${ativo ? "btn-tabela--perigo" : ""}"
                        data-acao="alternar" data-user-id="${Number(u.id)}">
                    ${ativo ? "Desativar" : "Ativar"}
                </button>
            </td>
        </tr>`;
    }).join("");
}

async function carregarUsuarios() {
    if (!service) return;
    mostrarLinhaUnica("Carregando usuários...");

    try {
        usuarios = await service.listUsers();
    } catch (error) {
        console.error("Erro ao carregar usuários:", error);

        // Token inválido/expirado ou conta que não é admin
        if (error.code === 401) {
            irParaLogin();
            return;
        }

        mostrarLinhaUnica("Não foi possível carregar os usuários.");
        toast.show("error", error.message);
        return;
    }

    renderizarEstatisticas();
    renderizarTabela();
}

async function alternarStatus(botao) {
    const id = Number(botao.dataset.userId);
    const usuario = usuarios.find(u => Number(u.id) === id);
    if (!usuario) return;

    const ativar = !estaAtivo(usuario);
    const pergunta = ativar
        ? `Reativar o acesso de ${usuario.name}?`
        : `Desativar ${usuario.name}? Essa pessoa não conseguirá mais entrar no sistema.`;

    if (!window.confirm(pergunta)) return;

    botao.disabled = true;

    try {
        await service.setUserActive(id, ativar);
        usuario.active = ativar ? 1 : 0;
        toast.show("success", ativar ? "Usuário ativado." : "Usuário desativado.");
        renderizarEstatisticas();
        renderizarTabela();
    } catch (error) {
        console.error("Erro ao alterar status:", error);
        toast.show("error", error.message);
        botao.disabled = false;
    }
}

$("#busca").addEventListener("input", renderizarTabela);

$("#tbodyUsers").addEventListener("click", (event) => {
    const botao = event.target.closest('[data-acao="alternar"]');
    if (botao) alternarStatus(botao);
});

carregarUsuarios();