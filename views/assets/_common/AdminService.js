import HttpClientBase from "./HttpClientBase.js";

// Chamadas da área administrativa. Exige o token de um administrador (type_id = 1).
export default class AdminService extends HttpClientBase {

    constructor() {
        super();

        const token = localStorage.getItem("token");

        if (!token) {
            throw new Error("Token de autenticação não encontrado.");
        }

        this.setAuthToken(token);
    }

    // GET /users/ — usuários comuns, com flocks_count e sheeps_count
    async listUsers() {
        const response = await this.get("/users/");

        if (response?.type !== "success") {
            const erro = new Error(response?.message || "Não foi possível listar os usuários.");
            erro.code = response?.code;
            throw erro;
        }

        // A API omite "data" quando a lista está vazia
        return Array.isArray(response.data) ? response.data : [];
    }

    // PUT /users/{id}/status — ativa (true) ou desativa (false) o usuário
    async setUserActive(id, active) {
        const response = await this.put(`/users/${id}/status`, { active: active ? 1 : 0 });

        if (response?.type !== "success") {
            throw new Error(response?.message || "Não foi possível alterar o status do usuário.");
        }

        return response.data;
    }
}