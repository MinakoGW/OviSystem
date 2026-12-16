import Users from "../../_common/classes/Users.js?v=admin-create-button-20261125";
import { criarToast } from "../../_common/Toast.js";

const users = new Users();
const toast = criarToast();
const form = document.querySelector(".form");
const opcaoAdmin = document.querySelector("#cadastrarComoAdmin");
const campoFazenda = document.querySelector("#campoFazenda");
const inputFazenda = campoFazenda.querySelector('input[name="farm"]');
const titulo = document.querySelector("#tituloCadastro");
const subtitulo = document.querySelector("#subtituloCadastro");
const avisoTipoCadastro = document.querySelector("#avisoTipoCadastro");
const botao = form.querySelector('button[type="submit"]');
const parametros = new URLSearchParams(window.location.search);
const veioDoPainelAdmin = parametros.get("return") === "admin-dashboard";

// O botão do painel abre esta tela diretamente no modo de cadastro administrativo.
if (parametros.get("admin") === "1") {
    opcaoAdmin.checked = true;
}

function atualizarTipoCadastro() {
    const admin = opcaoAdmin.checked;

    // O campo não fica apenas invisível: também é desabilitado e não participa
    // da validação nem do envio quando o cadastro é administrativo.
    campoFazenda.hidden = admin;
    inputFazenda.disabled = admin;
    inputFazenda.required = false;
    if (admin) inputFazenda.value = "";

    titulo.textContent = admin ? "Cadastrar administrador" : "Criar conta";
    subtitulo.textContent = admin
        ? "Crie uma conta para administrar o OviSystem."
        : "É rápido. Comece a gerenciar seu rebanho hoje."
    botao.textContent = admin ? "Cadastrar administrador" : "Criar conta";
}

opcaoAdmin.addEventListener("change", atualizarTipoCadastro);
atualizarTipoCadastro();

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const admin = opcaoAdmin.checked;
    const data = {
        name: String(formData.get("name") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        password: formData.get("password")
    };

    // A propriedade só faz parte do payload de usuário comum.
    if (!admin) {
        // O endpoint de usuário comum recebe a propriedade mesmo quando vazia.
        data.farm = String(formData.get("farm") || "").trim();
    }

    if (data.password !== formData.get("password2")) {
        toast.show("error", "As senhas não coincidem.");
        return;
    }

    botao.disabled = true;
    try {
        const response = admin
            ? await users.registerAdmin(data)
            : await users.register(data);

        if (![200, 201].includes(Number(response?.code))) {
            throw new Error(response?.message || "Não foi possível realizar o cadastro.");
        }

        toast.show("success", response.message || "Cadastro realizado com sucesso!");

        const sessaoAdmin = Boolean(
            localStorage.getItem("token") && localStorage.getItem("isAdmin") === "1"
        );

        // Quando o cadastro foi iniciado pelo botão do painel, mantém o admin logado
        // e retorna à área administrativa. O primeiro admin (bootstrap) vai para o login.
        if (admin && veioDoPainelAdmin && sessaoAdmin) {
            window.location.href = "admin-dashboard.html?adminCreated=1";
        } else {
            window.location.href = admin ? "login.html?admin=1" : "login.html";
        }
    } catch (error) {
        toast.show("error", error.message || "Falha no cadastro.");
    } finally {
        botao.disabled = false;
    }
});
