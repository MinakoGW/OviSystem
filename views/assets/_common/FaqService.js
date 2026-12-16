import HttpClientBase from "./HttpClientBase.js";

// Chamadas de FAQs para a área administrativa. Exige o token de um administrador (type_id = 1).
// A leitura pública da página inicial fica em assets/app/scripts/faqs.js.

function lerResposta(response, mensagemPadrao) {
    if (response?.type !== "success") {
        const erro = new Error(response?.message || mensagemPadrao);
        erro.code = response?.code;
        throw erro;
    }

    return response.data;
}

// A API omite "data" quando a lista está vazia
const comoLista = (data) => (Array.isArray(data) ? data : []);

export default class FaqService extends HttpClientBase {

    constructor() {
        super();

        const token = localStorage.getItem("token");

        if (!token) {
            throw new Error("Token de autenticação não encontrado.");
        }

        this.setAuthToken(token);
    }

    // GET /faqs/list — todas as FAQs (inclusive inativas), com category_name
    async listFaqs() {
        const response = await this.get("/faqs/list");
        return comoLista(lerResposta(response, "Não foi possível listar as FAQs."));
    }

    // GET /faqs-categories/list — categorias disponíveis para o select do formulário
    async listCategories() {
        const response = await this.get("/faqs-categories/list");
        return comoLista(lerResposta(response, "Não foi possível listar as categorias."));
    }

    // POST /faqs/
    async createFaq({ categoryId, question, answer }) {
        const response = await this.post("/faqs/", {
            faqs_categories_id: categoryId,
            question,
            answer
        });
        return lerResposta(response, "Não foi possível cadastrar a FAQ.");
    }

    // PUT /faqs/{id} — "active" (0/1) é opcional e serve para desativar/reativar
    async updateFaq(id, { categoryId, question, answer, active }) {
        const corpo = {
            faqs_categories_id: categoryId,
            question,
            answer
        };

        if (active !== undefined) {
            corpo.active = active ? 1 : 0;
        }

        const response = await this.put(`/faqs/${id}`, corpo);
        return lerResposta(response, "Não foi possível atualizar a FAQ.");
    }

    // POST /faqs-categories/
    async createCategory({ name }) {
        const response = await this.post("/faqs-categories/", { name });
        return lerResposta(response, "Não foi possível cadastrar a categoria.");
    }

    // PUT /faqs-categories/{id} — "active" (0/1) é opcional e serve para desativar/reativar
    async updateCategory(id, { name, active }) {
        const corpo = { name };

        if (active !== undefined) {
            corpo.active = active ? 1 : 0;
        }

        const response = await this.put(`/faqs-categories/${id}`, corpo);
        return lerResposta(response, "Não foi possível atualizar a categoria.");
    }
}
