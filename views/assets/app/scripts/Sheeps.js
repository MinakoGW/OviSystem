// Tela do lote aberto: lista as ovelhas, cadastra novas e abre o carrossel de fotos.
// O Flocks.js cuida da lista de lotes e só chama abrirOvelhasDoLote() ao abrir um deles.

import SheepsService from "../../_common/SheepsService.js";
import { criarToast } from "../../_common/Toast.js";
import { abrirGaleria, urlSegura } from "./SheepGallery.js";
import { pedirNovaOvelha, CORES_BRINCO, COR_BRINCO_HEX } from "./SheepModal.js";

const sheepsService = new SheepsService();
const toast = criarToast();

// Elementos HTML
const ovelhasSection = document.querySelector("#ovelhasSection");
const ovelhasGrid = document.querySelector("#ovelhasGrid");
const loteTitulo = document.querySelector("#loteTitulo");
const btnVoltar = document.querySelector("#btnVoltar");
const btnAddOvelha = document.querySelector("#btnAddOvelha");
const filtrosBar = document.querySelector("#filtrosBar");

// Estado da tela
let ovelhas = [];
let loteAtual = null;
let obterLotes = () => [];
let aoVoltar = () => {};

// Filtros ativos ("" = sem filtro). Sexo: "1" = fêmea, "0" = macho
const filtros = { brinco: "", sexo: "", numero: "" };

// Escapa caracteres especiais para evitar inserir HTML vindo da API
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Círculo do card: foto escolhida > cor do brinco > círculo vazio (sem emoji).
// O que aparece vem da API (cover_image_url): a primeira foto da ovelha, a foto que o
// usuário escolheu na galeria, ou nada quando ele pediu "só a cor do brinco".
function avatarHTML(o) {
    if (o.cover_image_url && urlSegura(o.cover_image_url)) {
        return `
            <div class="ovelha-card__avatar ovelha-card__avatar--foto" role="img"
                 aria-label="Foto da ovelha ${escapeHTML(o.number)}">
                <img src="${escapeHTML(o.cover_image_url)}" alt="" loading="lazy" />
            </div>`;
    }

    const cor = COR_BRINCO_HEX[o.eartag];

    if (cor) {
        return `
            <div class="ovelha-card__avatar ovelha-card__avatar--cor" role="img"
                 aria-label="Brinco ${escapeHTML(o.eartag)}" title="Brinco ${escapeHTML(o.eartag)}"
                 style="background:${cor}"></div>`;
    }

    return `<div class="ovelha-card__avatar ovelha-card__avatar--vazio" aria-hidden="true"></div>`;
}

// Resumo curto para o cartão: sexo, raça e brinco (o que estiver preenchido)
function descreverOvelha(o) {
    const partes = [];
    if (o.sex !== null && o.sex !== undefined && o.sex !== "") partes.push(Number(o.sex) === 1 ? "Fêmea" : "Macho");
    if (o.breed) partes.push(o.breed);
    if (o.eartag) partes.push(`Brinco ${o.eartag}`);
    return partes.length ? `${partes.join(" · ")} · Ver fotos` : "Ver fotos";
}

// Monta a barra de filtros (cor do brinco, sexo e número) dentro de #filtrosBar
function montarFiltros() {
    const opcoesCor = CORES_BRINCO
        .map(cor => `<option value="${escapeHTML(cor)}">${escapeHTML(cor)}</option>`)
        .join("");

    filtrosBar.innerHTML = `
        <div class="filtros-inner">
            <span class="filtros-titulo">Filtrar</span>
            <label class="filtro-campo">
                <span>Número</span>
                <input type="text" inputmode="numeric" data-filtro="numero"
                       placeholder="Ex.: 101" maxlength="10" autocomplete="off" />
            </label>
            <label class="filtro-campo">
                <span>Cor do brinco</span>
                <select data-filtro="brinco">
                    <option value="">Todas</option>
                    ${opcoesCor}
                    <option value="__sem__">Sem brinco</option>
                </select>
            </label>
            <label class="filtro-campo">
                <span>Sexo</span>
                <select data-filtro="sexo">
                    <option value="">Todos</option>
                    <option value="1">Fêmea</option>
                    <option value="0">Macho</option>
                </select>
            </label>
            <button type="button" class="btn btn--ghost filtro-limpar" data-acao="limpar-filtros" hidden>
                Limpar filtros
            </button>
            <span class="filtro-resultado" data-el="contador" aria-live="polite"></span>
        </div>
    `;
}

const filtrosAtivos = () => Object.values(filtros).some(valor => valor !== "");

// Zera os filtros e os campos da barra
function limparFiltros() {
    filtros.brinco = "";
    filtros.sexo = "";
    filtros.numero = "";

    filtrosBar.querySelectorAll("[data-filtro]").forEach(campo => { campo.value = ""; });
}

// Ovelhas do lote que passam por todos os filtros ativos
function filtrarOvelhas() {
    const numero = filtros.numero.trim();

    return ovelhas.filter(o => {
        // Número: basta conter os dígitos digitados (101 aparece ao buscar "10" ou "01")
        if (numero && !String(o.number ?? "").includes(numero)) return false;

        // Cor do brinco: "__sem__" pega as ovelhas sem brinco cadastrado
        if (filtros.brinco === "__sem__") {
            if (o.eartag) return false;
        } else if (filtros.brinco && o.eartag !== filtros.brinco) {
            return false;
        }

        // Sexo: ovelhas sem sexo informado não aparecem quando o filtro está ligado
        if (filtros.sexo !== "") {
            const temSexo = o.sex !== null && o.sex !== undefined && o.sex !== "";
            if (!temSexo || String(Number(o.sex)) !== filtros.sexo) return false;
        }

        return true;
    });
}

// Desenha os cartões (já filtrados) e atualiza a barra de filtros
function renderizarOvelhas() {
    // Sem ovelhas no lote não há o que filtrar
    filtrosBar.hidden = ovelhas.length === 0;

    if (ovelhas.length === 0) {
        ovelhasGrid.innerHTML = `<div class="empty-state"><p>Nenhuma ovelha neste lote.</p></div>`;
        return;
    }

    const visiveis = filtrarOvelhas();
    const ativos = filtrosAtivos();

    filtrosBar.querySelector('[data-acao="limpar-filtros"]').hidden = !ativos;

    const contador = filtrosBar.querySelector('[data-el="contador"]');
    contador.textContent = ativos
        ? `${visiveis.length} de ${ovelhas.length} ovelhas`
        : `${ovelhas.length} ${ovelhas.length === 1 ? "ovelha" : "ovelhas"}`;

    if (visiveis.length === 0) {
        ovelhasGrid.innerHTML = `
            <div class="empty-state">
                <p>Nenhuma ovelha encontrada com esses filtros.</p>
                <button type="button" class="btn btn--outline" data-acao="limpar-filtros">Limpar filtros</button>
            </div>`;
        return;
    }

    ovelhasGrid.innerHTML = visiveis.map(o => `
            <article class="ovelha-card" data-sheep-id="${o.id}">
                ${avatarHTML(o)}
                <div class="ovelha-card__info">
                    <span class="ovelha-card__codigo">Ovelha ${escapeHTML(o.number)}</span>
                    <span class="ovelha-card__sub">${escapeHTML(descreverOvelha(o).replace(/ · Ver fotos$/, ""))}</span>
                </div>
                <div class="ovelha-card__actions" aria-label="Ações da ovelha ${escapeHTML(o.number)}">
                    <button type="button" class="ovelha-card__action ovelha-card__action--photos"
                            data-open-gallery="${o.id}">
                        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                            <rect x="2.5" y="3.5" width="15" height="13" rx="2"></rect>
                            <circle cx="7" cy="8" r="1.5"></circle>
                            <path d="m4 14 4-4 2.5 2.5 2-2L16 14"></path>
                        </svg>
                        <span>Ver fotos</span>
                    </button>
                    <button type="button" class="ovelha-card__action ovelha-card__action--history"
                            data-veterinary-history="${o.id}">
                        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                            <path d="M5 3.5v4a5 5 0 0 0 10 0v-4"></path>
                            <path d="M3.5 3.5h3M13.5 3.5h3M10 12.5v1.2a2.3 2.3 0 0 0 4.6 0v-.2"></path>
                            <circle cx="14.6" cy="11.5" r="1.2"></circle>
                        </svg>
                        <span>Histórico veterinário</span>
                        <svg class="ovelha-card__arrow" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                            <path d="m7.5 4 6 6-6 6"></path>
                        </svg>
                    </button>
                </div>
            </article>
        `).join("");
}

async function carregarOvelhas(flockId) {
    ovelhasGrid.innerHTML = "<p>Carregando ovelhas...</p>";

    try {
        ovelhas = await sheepsService.listByFlock(flockId);
        renderizarOvelhas();
    } catch (error) {
        console.error("Erro ao carregar ovelhas:", error);
        filtrosBar.hidden = true;
        ovelhasGrid.innerHTML = "<p>Não foi possível carregar as ovelhas.</p>";
    }
}

// As ações ficam explícitas no card: fotos e histórico têm botões próprios.
function abrirGaleriaDoCard(event) {
    const historyButton = event.target.closest("[data-veterinary-history]");
    if (historyButton) {
        const sheepId = historyButton.dataset.veterinaryHistory;
        sessionStorage.setItem("oviHistoricoId", sheepId);
        window.location.href = "historico-veterinario.html";
        return;
    }

    const photosButton = event.target.closest("[data-open-gallery]");
    if (!photosButton) return;

    const ovelha = ovelhas.find(item => Number(item.id) === Number(photosButton.dataset.openGallery));
    if (ovelha) abrirGaleria(ovelha, { aoAlterarCapa: capa => atualizarCapaDoCard(ovelha, capa) });
}

// A galeria avisa quando a foto do card muda; atualiza só o card, sem recarregar o lote
function atualizarCapaDoCard(ovelha, capa) {
    ovelha.cover_image_id = capa ? capa.id : null;
    ovelha.cover_image_url = capa ? capa.url : null;

    if (ovelhas.includes(ovelha)) renderizarOvelhas();
}

async function adicionarOvelha() {
    // O botão só aparece com um lote aberto; confere mesmo assim
    if (!loteAtual) return;

    const lotes = obterLotes();

    // Mãe/pai podem estar em qualquer lote: busca as ovelhas de todos os lotes
    let parentes = [];
    try {
        const listas = await Promise.all(lotes.map(l => sheepsService.listByFlock(l.id)));
        parentes = listas.flatMap((lista, i) => lista.map(o => ({ ...o, lote: lotes[i].name })));
    } catch (error) {
        console.error("Erro ao carregar possíveis pais:", error);
    }

    const dados = await pedirNovaOvelha(loteAtual, parentes);

    if (dados === null) return;

    try {
        await sheepsService.create(dados);
        toast.show("success", "Ovelha cadastrada com sucesso!");

        // Limpa os filtros para a ovelha recém-cadastrada não ficar escondida
        limparFiltros();
        await carregarOvelhas(loteAtual.id);
    } catch (error) {
        console.error("Erro ao cadastrar ovelha:", error);
        toast.show("error", error.message);
    }
}

// Mostra a tela do lote (chamado pelo Flocks.js)
export function abrirOvelhasDoLote(lote) {
    loteAtual = lote;
    loteTitulo.textContent = lote.name;
    ovelhasSection.classList.remove("ovelhas-section--hidden");
    btnAddOvelha.hidden = false; // adicionar ovelha só com o lote aberto

    limparFiltros(); // cada lote começa sem filtros
    carregarOvelhas(lote.id);
}

function voltar() {
    loteAtual = null;
    ovelhas = [];
    ovelhasSection.classList.add("ovelhas-section--hidden");
    btnAddOvelha.hidden = true;

    aoVoltar();
}

// Liga os eventos da tela. `obterLotes` devolve a lista atual de lotes (para o modal
// de nova ovelha) e `aoVoltar` é chamado quando o usuário volta para a lista de lotes.
export function configurarOvelhas({ obterLotes: lotesFn, aoVoltar: voltarFn } = {}) {
    if (lotesFn) obterLotes = lotesFn;
    if (voltarFn) aoVoltar = voltarFn;
}

montarFiltros();

// Selects filtram ao mudar; o campo de número filtra a cada dígito
filtrosBar.addEventListener("input", event => {
    const campo = event.target.closest("[data-filtro]");
    if (!campo) return;

    filtros[campo.dataset.filtro] = campo.value;
    renderizarOvelhas();
});

function aoClicarEmLimpar(event) {
    if (!event.target.closest('[data-acao="limpar-filtros"]')) return;

    limparFiltros();
    renderizarOvelhas();
}

filtrosBar.addEventListener("click", aoClicarEmLimpar);
ovelhasGrid.addEventListener("click", aoClicarEmLimpar);
ovelhasGrid.addEventListener("click", abrirGaleriaDoCard);

// Foto que não carrega (arquivo apagado, servidor fora do ar): volta para a cor do brinco.
// O evento "error" não borbulha, por isso o listener é de captura.
ovelhasGrid.addEventListener("error", event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.closest(".ovelha-card__avatar--foto")) return;

    const card = img.closest("[data-sheep-id]");
    const ovelha = ovelhas.find(item => Number(item.id) === Number(card?.dataset.sheepId));

    if (ovelha) {
        ovelha.cover_image_url = null;
        renderizarOvelhas();
    }
}, true);
btnAddOvelha.addEventListener("click", adicionarOvelha);
btnVoltar.addEventListener("click", voltar);