// FAQs da página inicial (pública): mostra todas as FAQs ativas cadastradas pelo administrador.
// Script clássico (sem import/export) para funcionar com qualquer <script> usado no index.html.

const FAQS_API_URL = "http://localhost/OviSystem/api/faqs/active";

async function fetchFAQs() {
    const listFaqs = document.querySelector(".faq__list");
    if (!listFaqs) return;

    const mostrarMensagem = (texto) => {
        const item = document.createElement("li");
        item.className = "faq__empty";
        item.textContent = texto;
        listFaqs.replaceChildren(item);
    };

    try {
        const response = await fetch(FAQS_API_URL);
        const json = await response.json();

        if (json.type !== "success") {
            throw new Error(json.message || "Resposta inesperada da API");
        }

        // A API omite "data" quando não há FAQs ativas
        const faqs = Array.isArray(json.data) ? json.data : [];

        if (faqs.length === 0) {
            mostrarMensagem("Nenhuma pergunta frequente cadastrada por enquanto.");
            return;
        }

        // Limpa antes de renderizar para nunca duplicar itens
        listFaqs.replaceChildren();

        faqs.forEach(faq => {
            const item = document.createElement("li");
            const details = document.createElement("details");
            const summary = document.createElement("summary");
            const answer = document.createElement("p");

            details.className = "faq__item";
            // textContent: o texto vem do banco e nunca deve ser interpretado como HTML
            summary.textContent = faq.question;
            answer.textContent = faq.answer;

            details.append(summary, answer);
            item.append(details);
            listFaqs.append(item);
        });
    } catch (error) {
        console.error("Erro ao carregar as FAQs:", error);
        mostrarMensagem("Não foi possível carregar as perguntas frequentes agora.");
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fetchFAQs);
} else {
    fetchFAQs();
}
