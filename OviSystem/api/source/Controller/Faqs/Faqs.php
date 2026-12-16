<?php

namespace Source\Controller\Faqs;

use Source\Controller\Api;
use Source\Models\Faq\Faq;
use Source\Models\Faq\FaqCategory;

class Faqs extends Api
{
    // As colunas question e answer são VARCHAR(255) no banco.
    private const MAX_LENGTH = 255;

    /**
     * GET /faqs/list — (admin) todas as FAQs, inclusive inativas, com o nome da categoria.
     */
    public function listAll (array $data): void
    {
        if (!$this->requireAdmin()) {
            return;
        }

        $faq = new Faq();
        $this->call(200, "success", "Lista de FAQs", "success")->back($faq->listWithCategory(false));
    }

    /**
     * GET /faqs/active — (público) FAQs ativas, usadas na página inicial.
     */
    public function listActive (array $data): void
    {
        $faq = new Faq();
        $this->call(200, "success", "Lista de FAQs ativas", "success")->back($faq->listWithCategory(true));
    }

    public function listById(array $data): void
    {
        if(!isset($data["faqId"]) || empty($data["faqId"]) || !filter_var($data["faqId"], FILTER_VALIDATE_INT)) {
            $this->call(
                400,
                "bad_request",
                "ID da FAQ é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $faq = new Faq();
        if(!$faq->selectById($data["faqId"])) {
            $this->call(
                404,
                "not_found",
                "FAQ não encontrada",
                "error"
            )->back(null);
            return;
        }

        $this->call(200, "success", "FAQ encontrada", "success")->back($this->toArray($faq));
    }

    public function listByCategory(array $data): void
    {
        if (!isset($data["categoryId"]) || empty($data["categoryId"]) || !filter_var($data["categoryId"], FILTER_VALIDATE_INT)) {
            $this->call(400, "bad_request", "ID da categoria é obrigatório e deve ser um número inteiro", "error")->back();
            return;
        }

        $faq = new Faq();
        $categoryId = (int)$data["categoryId"];

        $this->call(200, "success", "Lista de FAQs por categoria", "success")
            ->back($faq->selectAll(["active = 1", "faqs_categories_id = {$categoryId}"]));
    }

    /**
     * POST /faqs/ — (admin) JSON: { faqs_categories_id, question, answer }
     */
    public function insert (array $data): void
    {
        $data = $this->mergeJsonBody($data);

        if (!$this->requireAdmin()) {
            return;
        }

        if (!$this->validate($data) || !$this->validateLimits($data) || !$this->categoryIsUsable($data)) {
            return;
        }

        $faq = new Faq(
            null,
            $this->categoryIdFrom($data),
            trim($data["question"]),
            trim($data["answer"])
        );

        if(!$faq->insert()){
            $this->call(500, "internal_server_error", $faq->getErrorMessage(), "error")->back();
            return;
        }

        // Relê do banco para devolver exatamente o que foi gravado (inclusive o active padrão)
        $faq->selectById($faq->getId());

        $this->call(201, "success", "FAQ inserida com sucesso", "success")->back($this->toArray($faq));
    }

    /**
     * PUT /faqs/{faqId} — (admin) JSON: { faqs_categories_id, question, answer, active? }
     */
    public function update (array $data): void
    {
        $data = $this->mergeJsonBody($data);

        if (!$this->requireAdmin()) {
            return;
        }

        if(!isset($data["faqId"]) || !filter_var($data["faqId"], FILTER_VALIDATE_INT)) {
            $this->call(
                400,
                "bad_request",
                "ID da FAQ é obrigatório e deve ser um número inteiro",
                "error"
            )->back();
            return;
        }

        if (!$this->validate($data) || !$this->validateLimits($data) || !$this->categoryIsUsable($data)) {
            return;
        }

        $faqId = (int) $data["faqId"];

        $current = new Faq();
        if (!$current->selectById($faqId)) {
            $this->call(404, "not_found", "FAQ não encontrada", "error")->back();
            return;
        }

        $active = null;
        if (array_key_exists("active", $data) && $data["active"] !== null && $data["active"] !== "") {
            $active = filter_var($data["active"], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($active === null) {
                $this->call(400, "bad_request", "O campo active deve ser 0 ou 1", "error")->back();
                return;
            }
            $active = $active ? 1 : 0;
        }

        $faq = new Faq(
            null,
            $this->categoryIdFrom($data),
            trim($data["question"]),
            trim($data["answer"]),
            $active
        );

        // O MySQL não conta como "linha alterada" um UPDATE com os mesmos valores;
        // sem este teste, salvar sem mudar nada viraria um erro 500.
        $unchanged = $current->getFaqsCategoriesId() === $faq->getFaqsCategoriesId()
            && $current->getQuestion() === $faq->getQuestion()
            && $current->getAnswer() === $faq->getAnswer()
            && ($active === null || $current->getActive() === $active);

        if (!$unchanged && !$faq->updateById($faqId)) {
            $this->call(500, "internal_server_error", $faq->getErrorMessage(), "error")->back();
            return;
        }

        $saved = new Faq();
        $saved->selectById($faqId);

        $this->call(200, "success", "FAQ atualizada com sucesso", "success")->back($this->toArray($saved));
    }

    public function validate (array $data): bool
    {
        $categoryId = $this->categoryIdFrom($data);
        $question = isset($data["question"]) && is_string($data["question"]) ? trim($data["question"]) : "";
        $answer = isset($data["answer"]) && is_string($data["answer"]) ? trim($data["answer"]) : "";

        if ($categoryId === null || $question === "" || $answer === "") {
            $this->call(
                400,
                "bad_request",
                "Os campos question, answer e faqs_categories_id são obrigatórios",
                "error"
            )->back();
            return false;
        }

        return true;
    }

    /**
     * DELETE /faqs/delete/{faqId} — (admin) desativa a FAQ (exclusão lógica).
     */
    public function delete(array $data): void
    {
        $data = $this->mergeJsonBody($data);

        if (!$this->requireAdmin()) {
            return;
        }

        if (!isset($data["faqId"]) || !filter_var($data["faqId"], FILTER_VALIDATE_INT)) {
            $this->call(
                400,
                "bad_request",
                "ID inválido",
                "error"
            )->back();
            return;
        }

        $faq = new Faq();

        if (!$faq->softDeleteById($data["faqId"])) {
            $this->call(
                404,
                "not_found",
                $faq->getErrorMessage(),
                "error"
            )->back();
            return;
        }

        $this->call(
            200,
            "success",
            "FAQ desativada com sucesso",
            "success"
        )->back();
    }

    // ------------------------------------------------------------------
    // Auxiliares
    // ------------------------------------------------------------------

    /** Só administradores (type_id = 1) passam; responde 401 e devolve false caso contrário. */
    private function requireAdmin(): bool
    {
        if (!$this->authToken(1)) {
            $this->call(401, "unauthorized", "Acesso restrito ao administrador.", "error")->back();
            return false;
        }
        return true;
    }

    private function mergeJsonBody(array $data): array
    {
        $json = json_decode(file_get_contents("php://input"), true);
        return array_merge($data, is_array($json) ? $json : []);
    }

    /** Aceita faqs_categories_id (nome da coluna) ou faqs_category_id (nome antigo da API). */
    private function categoryIdFrom(array $data): ?int
    {
        $raw = $data["faqs_categories_id"] ?? $data["faqs_category_id"] ?? null;
        $id = filter_var($raw, FILTER_VALIDATE_INT);
        return ($id === false || $id < 1) ? null : $id;
    }

    private function validateLimits(array $data): bool
    {
        if (mb_strlen(trim($data["question"])) > self::MAX_LENGTH) {
            $this->call(400, "bad_request", "A pergunta pode ter no máximo " . self::MAX_LENGTH . " caracteres.", "error")->back();
            return false;
        }

        if (mb_strlen(trim($data["answer"])) > self::MAX_LENGTH) {
            $this->call(400, "bad_request", "A resposta pode ter no máximo " . self::MAX_LENGTH . " caracteres.", "error")->back();
            return false;
        }

        return true;
    }

    /** A categoria precisa existir e estar ativa; evita estourar a chave estrangeira com um erro 500 genérico. */
    private function categoryIsUsable(array $data): bool
    {
        $category = new FaqCategory();

        if (!$category->selectById((int) $this->categoryIdFrom($data))) {
            $this->call(404, "not_found", "Categoria não encontrada", "error")->back();
            return false;
        }

        if ((int) $category->getActive() !== 1) {
            $this->call(400, "bad_request", "A categoria selecionada está inativa", "error")->back();
            return false;
        }

        return true;
    }

    private function toArray(Faq $faq): array
    {
        return [
            "id" => $faq->getId(),
            "faqs_categories_id" => $faq->getFaqsCategoriesId(),
            "question" => $faq->getQuestion(),
            "answer" => $faq->getAnswer(),
            "active" => $faq->getActive()
        ];
    }
}
