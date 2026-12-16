import HttpClientBase from "../../_common/HttpClientBase.js";

const api = new HttpClientBase();
const token = localStorage.getItem("token");
if (token) api.setAuthToken(token);

const sheepId = Number(sessionStorage.getItem("oviHistoricoId") || 0);
const categories = ["vacinas", "feridas", "doencas", "vermifugacoes", "tratamentos"];
const endpoints = {
  vacinas: "/Vaccines",
  feridas: "/Wounds",
  doencas: "/Diseases",
  vermifugacoes: "/Dewormings",
  tratamentos: "/Treatments"
};

const fields = {
  vacinas: [
    ["name", "Vacina / medicamento", "text"],
    ["aplication_date", "Data de aplicação", "date"],
    ["dose", "Dose", "text"],
    ["aplicator", "Aplicador", "text"],
    ["observation", "Observações", "text"]
  ],
  feridas: [
    ["description", "Descrição", "text"],
    ["date", "Data", "date"],
    ["location", "Local no corpo", "text"],
    ["severity", "Gravidade", "text"],
    ["situation", "Situação", "text"],
    ["treatment", "Tratamento", "text"],
    ["observation", "Observações", "text"]
  ],
  doencas: [
    ["name", "Doença / diagnóstico", "text"],
    ["start_date", "Data de início", "date"],
    ["end_date", "Data de encerramento", "date"],
    ["situation", "Situação", "text"],
    ["veterinarian", "Veterinário", "text"],
    ["treatment", "Tratamento", "text"],
    ["observation", "Observações", "text"]
  ],
  vermifugacoes: [
    ["vermifuge", "Vermífugo / produto", "text"],
    ["aplication_date", "Data de aplicação", "date"],
    ["next_aplication", "Próxima aplicação", "date"],
    ["dose", "Dose", "text"],
    ["via", "Via de administração", "text"],
    ["aplicator", "Aplicador", "text"],
    ["observation", "Observações", "text"]
  ],
  tratamentos: [
    ["type", "Tipo de tratamento", "text"],
    ["medications", "Medicamento(s)", "text"],
    ["start_date", "Data de início", "date"],
    ["end_date", "Data de encerramento", "date"],
    ["dose_frequency", "Dose / frequência", "text"],
    ["veterinarian", "Veterinário", "text"],
    ["observations", "Observações", "text"]
  ]
};

const emptyText = {
  vacinas: "Nenhuma vacinação registrada ainda.",
  feridas: "Nenhuma ferida ou lesão registrada.",
  doencas: "Nenhuma doença registrada.",
  vermifugacoes: "Nenhuma vermifugação registrada.",
  tratamentos: "Nenhum tratamento registrado."
};
const icons = { vacinas: "💉", feridas: "🩹", doencas: "🦠", vermifugacoes: "🧴", tratamentos: "💊" };
const records = Object.fromEntries(categories.map(category => [category, []]));
const editing = Object.fromEntries(categories.map(category => [category, null]));
const formFieldIds = {
  vacinas: { name: "fVacina-vacinas", aplication_date: "fData-vacinas", dose: "fDose-vacinas", aplicator: "fAplicador-vacinas", observation: "fObs-vacinas" },
  feridas: { description: "fDesc-feridas", date: "fData-feridas", location: "fLocal-feridas", severity: "fGravidade-feridas", situation: "fSituacao-feridas", treatment: "fTratamento-feridas", observation: "fObs-feridas" },
  doencas: { name: "fDoenca-doencas", start_date: "fDataInicio-doencas", end_date: "fDataFim-doencas", situation: "fSituacao-doencas", veterinarian: "fVet-doencas", treatment: "fTratamento-doencas", observation: "fObs-doencas" },
  vermifugacoes: { vermifuge: "fProduto-vermifugacoes", aplication_date: "fData-vermifugacoes", next_aplication: "fProxima-vermifugacoes", dose: "fDose-vermifugacoes", via: "fVia-vermifugacoes", aplicator: "fAplicador-vermifugacoes", observation: "fObs-vermifugacoes" },
  tratamentos: { type: "fTratamento-tratamentos", medications: "fMed-tratamentos", start_date: "fDataInicio-tratamentos", end_date: "fDataFim-tratamentos", dose_frequency: "fDoseFreq-tratamentos", veterinarian: "fVet-tratamentos", observations: "fObs-tratamentos" }
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
const fmtDate = value => {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : "—";
};
const value = (id) => (document.getElementById(id)?.value ?? "").trim();
const nullable = value => value === "" ? null : value;

function showError(error) {
  console.error(error);
  alert(error.message || "Ocorreu um erro ao comunicar com a API.");
}

async function requestData(response) {
  if (!response || response.code >= 400 || response.status === "error") {
    throw new Error(response?.message || "A API não conseguiu concluir a operação.");
  }
  return response.data;
}

async function loadCategory(category) {
  const response = await api.get(`${endpoints[category]}/sheep/${sheepId}`);
  records[category] = (await requestData(response)) || [];
  renderList(category);
}

function badge(value, map) {
  return value && map[value]
    ? `<span class="badge">${escapeHtml(map[value])}</span>`
    : "—";
}
function cell(value) {
  return `<td class="hv-cell-trunc" title="${escapeHtml(value || "")}">${escapeHtml(value || "—")}</td>`;
}
function rowCells(category, record) {
  if (category === "vacinas") return `
    <td><strong>${escapeHtml(record.name)}</strong></td>
    <td>${fmtDate(record.aplication_date)}</td>
    ${cell(record.dose)}${cell(record.aplicator)}${cell(record.observation)}`;
  if (category === "feridas") return `
    <td><strong>${escapeHtml(record.description)}</strong></td>
    ${cell(record.location)}<td>${fmtDate(record.date)}</td>
    <td>${badge(record.severity, { leve: "Leve", moderado: "Moderada", grave: "Grave" })}</td>
    <td>${badge(record.situation, { aberta: "Aberta", cicatrizando: "Cicatrizando", curada: "Curada" })}</td>
    ${cell(record.treatment)}${cell(record.observation)}`;
  if (category === "doencas") return `
    <td><strong>${escapeHtml(record.name)}</strong></td>
    <td>${fmtDate(record.start_date)}</td><td>${fmtDate(record.end_date)}</td>
    <td>${badge(record.situation, { ativa: "Ativa", recuperado: "Recuperado", cronico: "Crônica" })}</td>
    ${cell(record.veterinarian)}${cell(record.treatment)}${cell(record.observation)}`;
  if (category === "vermifugacoes") return `
    <td><strong>${escapeHtml(record.vermifuge)}</strong></td>
    <td>${fmtDate(record.aplication_date)}</td>${cell(record.dose)}${cell(record.via)}
    <td>${fmtDate(record.next_aplication)}</td>${cell(record.aplicator)}${cell(record.observation)}`;
  return `
    <td><strong>${escapeHtml(record.type)}</strong></td>${cell(record.medications)}
    <td>${fmtDate(record.start_date)}</td><td>${fmtDate(record.end_date)}</td>
    ${cell(record.dose_frequency)}${cell(record.veterinarian)}${cell(record.observations)}`;
}
function tableHeader(category) {
  return {
    vacinas: "<tr><th>Vacina / Medicamento</th><th>Data</th><th>Dose</th><th>Aplicador</th><th>Observações</th><th>Ações</th></tr>",
    feridas: "<tr><th>Descrição</th><th>Local</th><th>Data</th><th>Gravidade</th><th>Situação</th><th>Tratamento</th><th>Obs.</th><th>Ações</th></tr>",
    doencas: "<tr><th>Doença / Diagnóstico</th><th>Início</th><th>Fim</th><th>Situação</th><th>Veterinário</th><th>Tratamento</th><th>Obs.</th><th>Ações</th></tr>",
    vermifugacoes: "<tr><th>Produto</th><th>Data</th><th>Dose</th><th>Via</th><th>Próxima</th><th>Aplicador</th><th>Obs.</th><th>Ações</th></tr>",
    tratamentos: "<tr><th>Tratamento</th><th>Medicamento</th><th>Início</th><th>Fim</th><th>Dose / Freq.</th><th>Veterinário</th><th>Obs.</th><th>Ações</th></tr>"
  }[category];
}

function renderList(category) {
  const container = document.getElementById(`lista-${category}`);
  const count = document.getElementById(`count-${category}`);
  const list = records[category];
  if (count) count.textContent = list.length;

  if (!list.length) {
    container.innerHTML = `<div class="hv-vazio"><div class="hv-vazio__icon">${icons[category]}</div><p>${emptyText[category]}</p></div>`;
    return;
  }

  container.innerHTML = `<table class="hv-tabela"><thead>${tableHeader(category)}</thead><tbody>
    ${list.map(record => `<tr>${rowCells(category, record)}
      <td class="hv-acoes">
        <button class="btn btn--sm" data-edit="${category}" data-id="${record.id}">Editar</button>
        <button class="btn btn--danger btn--sm" data-delete="${category}" data-id="${record.id}">Excluir</button>
      </td></tr>`).join("")}
    </tbody></table>`;

  container.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => editRecord(category, Number(button.dataset.id)));
  });
  container.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => deleteRecord(category, Number(button.dataset.id)));
  });
}

function editRecord(category, id) {
  const record = records[category].find(item => Number(item.id) === id);
  if (!record) return;

  editing[category] = id;
  for (const [key, inputId] of Object.entries(formFieldIds[category])) {
    const input = document.getElementById(inputId);
    if (input) input.value = record[key] ?? "";
  }

  const button = document.getElementById(`btn-registrar-${category}`);
  button.textContent = "Salvar alterações";
  const cancelButton = document.getElementById(`btn-cancelar-${category}`);
  if (cancelButton) cancelButton.hidden = false;
  button.scrollIntoView({ behavior: "smooth", block: "center" });
}

function cancelEdit(category, inputIds) {
  editing[category] = null;
  clearFields(inputIds);
  document.getElementById(`btn-registrar-${category}`).textContent = "+ Registrar";
  const cancelButton = document.getElementById(`btn-cancelar-${category}`);
  if (cancelButton) cancelButton.hidden = true;
}

async function deleteRecord(category, id) {
  if (!confirm("Deseja realmente excluir este registro?")) return;
  try {
    await requestData(await api.delete(`${endpoints[category]}/${id}`));
    await loadCategory(category);
  } catch (error) { showError(error); }
}

function clearFields(ids) {
  ids.forEach(id => { const element = document.getElementById(id); if (element) element.value = ""; });
}

function bindInsert(category, buttonId, inputIds, requiredValues, buildPayload) {
  const button = document.getElementById(buttonId);
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.id = `btn-cancelar-${category}`;
  cancelButton.className = "btn btn--ghost btn--sm";
  cancelButton.textContent = "Cancelar edição";
  cancelButton.hidden = true;
  button.after(cancelButton);
  cancelButton.addEventListener("click", () => cancelEdit(category, inputIds));

  button.addEventListener("click", async () => {
    if (requiredValues.some(item => !item.value())) {
      alert(`Preencha os campos obrigatórios: ${requiredValues.map(item => item.label).join(" e ")}.`);
      return;
    }
    try {
      const payload = buildPayload();
      if (editing[category] !== null) {
        await requestData(await api.put(`${endpoints[category]}/${editing[category]}`, payload));
      } else {
        await requestData(await api.post(`${endpoints[category]}/`, {
          sheeps_id: sheepId,
          ...payload
        }));
      }
      cancelEdit(category, inputIds);
      await loadCategory(category);
    } catch (error) { showError(error); }
  });
}

function bindForms() {
  bindInsert("vacinas", "btn-registrar-vacinas",
    ["fVacina-vacinas", "fData-vacinas", "fDose-vacinas", "fAplicador-vacinas", "fObs-vacinas"],
    [{ value: () => value("fVacina-vacinas"), label: "Vacina / Medicamento" }, { value: () => value("fData-vacinas"), label: "Data" }],
    () => ({ name: value("fVacina-vacinas"), aplication_date: value("fData-vacinas"), dose: nullable(value("fDose-vacinas")), aplicator: nullable(value("fAplicador-vacinas")), observation: nullable(value("fObs-vacinas")) }));

  bindInsert("feridas", "btn-registrar-feridas",
    ["fDesc-feridas", "fLocal-feridas", "fData-feridas", "fGravidade-feridas", "fSituacao-feridas", "fTratamento-feridas", "fObs-feridas"],
    [{ value: () => value("fDesc-feridas"), label: "Descrição" }, { value: () => value("fData-feridas"), label: "Data" }],
    () => ({ description: value("fDesc-feridas"), date: value("fData-feridas"), location: nullable(value("fLocal-feridas")), severity: nullable(value("fGravidade-feridas")), situation: nullable(value("fSituacao-feridas")), treatment: nullable(value("fTratamento-feridas")), observation: nullable(value("fObs-feridas")) }));

  bindInsert("doencas", "btn-registrar-doencas",
    ["fDoenca-doencas", "fDataInicio-doencas", "fDataFim-doencas", "fSituacao-doencas", "fVet-doencas", "fTratamento-doencas", "fObs-doencas"],
    [{ value: () => value("fDoenca-doencas"), label: "Doença" }, { value: () => value("fDataInicio-doencas"), label: "Data de início" }],
    () => ({ name: value("fDoenca-doencas"), start_date: value("fDataInicio-doencas"), end_date: nullable(value("fDataFim-doencas")), situation: nullable(value("fSituacao-doencas")), veterinarian: nullable(value("fVet-doencas")), treatment: nullable(value("fTratamento-doencas")), observation: nullable(value("fObs-doencas")) }));

  bindInsert("vermifugacoes", "btn-registrar-vermifugacoes",
    ["fProduto-vermifugacoes", "fData-vermifugacoes", "fProxima-vermifugacoes", "fDose-vermifugacoes", "fVia-vermifugacoes", "fAplicador-vermifugacoes", "fObs-vermifugacoes"],
    [{ value: () => value("fProduto-vermifugacoes"), label: "Vermífugo" }, { value: () => value("fData-vermifugacoes"), label: "Data" }],
    () => ({ vermifuge: value("fProduto-vermifugacoes"), aplication_date: value("fData-vermifugacoes"), next_aplication: nullable(value("fProxima-vermifugacoes")), dose: nullable(value("fDose-vermifugacoes")), via: nullable(value("fVia-vermifugacoes")), aplicator: nullable(value("fAplicador-vermifugacoes")), observation: nullable(value("fObs-vermifugacoes")) }));

  bindInsert("tratamentos", "btn-registrar-tratamentos",
    ["fTratamento-tratamentos", "fMed-tratamentos", "fDataInicio-tratamentos", "fDataFim-tratamentos", "fDoseFreq-tratamentos", "fVet-tratamentos", "fObs-tratamentos"],
    [{ value: () => value("fTratamento-tratamentos"), label: "Tipo de tratamento" }, { value: () => value("fDataInicio-tratamentos"), label: "Data de início" }],
    () => ({ type: value("fTratamento-tratamentos"), medications: nullable(value("fMed-tratamentos")), start_date: value("fDataInicio-tratamentos"), end_date: nullable(value("fDataFim-tratamentos")), dose_frequency: nullable(value("fDoseFreq-tratamentos")), veterinarian: nullable(value("fVet-tratamentos")), observations: nullable(value("fObs-tratamentos")) }));
}

function bindTabs() {
  document.querySelectorAll(".hv-tab").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".hv-tab").forEach(item => item.classList.remove("active"));
      document.querySelectorAll(".hv-panel").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      document.getElementById(`tab-${button.dataset.tab}`).classList.add("active");
    });
  });
}

async function carregarCabecalhoOvelha() {
  const response = await api.get(`/Sheeps/${sheepId}`);
  const sheep = await requestData(response);
  document.getElementById("hv-header-generico").style.display = "none";
  document.getElementById("hv-header-ovelha").style.display = "block";
  document.getElementById("hv-avatar").textContent = "🐑";
  document.getElementById("hv-codigo").textContent = `Ovelha #${sheep.number ?? sheep.id}`;
  document.getElementById("hv-sub").textContent = "Histórico veterinário";
}

async function init() {
  if (!token) {
    alert("Sua sessão expirou. Faça login novamente.");
    window.location.href = "login.html";
    return;
  }
  if (!sheepId) {
    alert("Nenhuma ovelha foi selecionada.");
    window.location.href = "lotes.html";
    return;
  }

  bindTabs();
  bindForms();
  try {
    await carregarCabecalhoOvelha();
    await Promise.all(categories.map(loadCategory));
  } catch (error) {
    showError(error);
  }
}

init();
