import Users from "../../_common/classes/Users.js?v=admin-login-fix-20261125";
import { criarToast } from "../../_common/Toast.js";

const users = new Users();
const toast = criarToast();
const form = document.querySelector(".form");
const adminToggle = document.querySelector("#entrarComoAdmin");
const titulo = document.querySelector(".auth__card h1");
const subtitulo = document.querySelector(".auth__sub");

// O cadastro administrativo redireciona para login.html?admin=1.
// Também evita depender de um estado antigo do formulário/navegador.
if (adminToggle && new URLSearchParams(window.location.search).get("admin") === "1") {
    adminToggle.checked = true;
    titulo.textContent = "Entrar como administrador";
    subtitulo.textContent = "Acesse o painel administrativo do OviSystem.";
}

adminToggle?.addEventListener("change", () => {
    titulo.textContent = adminToggle.checked ? "Entrar como administrador" : "Entrar";
    subtitulo.textContent = adminToggle.checked
        ? "Acesse o painel administrativo do OviSystem."
        : "Acesse o painel do seu rebanho.";
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const comoAdmin = Boolean(adminToggle?.checked);
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    try {
        const response = comoAdmin
            ? await users.loginAdminFromForm(form)
            : await users.loginFromForm(form);
        if (Number(response?.code) !== 200 || !response?.data?.token) {
            throw new Error(response?.message || "Falha no login. Verifique suas credenciais.");
        }
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("usersId", response.data.id);
        localStorage.setItem("photo", response.data.photo || "");
        localStorage.setItem("userType", String(response.data.userType ?? (comoAdmin ? 1 : 2)));
        if (comoAdmin) {
            localStorage.setItem("isAdmin", "1");
            location.href = "admin-dashboard.html";
        } else {
            localStorage.removeItem("isAdmin");
            location.href = "lotes.html";
        }
    } catch (error) {
        toast.show("error", error.message || "Falha no login.");
    } finally {
        botao.disabled = false;
    }
});
