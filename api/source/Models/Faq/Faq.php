<?php

namespace Source\Models\Faq;

use PDOException;
use Source\Core\Model;
use Source\Core\Connect;

class Faq extends Model
{
    private ?int $id;
    private ?int $faqsCategoriesId;
    private ?string $question;
    private ?string $answer;
    private ?int $active;

    public function __construct(?int $id = null, ?int $faqsCategoriesId = null, ?string $question = null, ?string $answer = null, ?int $active = null)
    {
        $this->id = $id;
        $this->faqsCategoriesId = $faqsCategoriesId;
        $this->question = $question;
        $this->answer = $answer;
        $this->active = $active;

        $this->table = 'faqs';
        $this->primaryKey = 'id';
        // O nome (camelCase) precisa virar o nome da coluna (snake_case) do banco:
        // faqsCategoriesId -> faqs_categories_id
        $this->fillable = ['faqsCategoriesId', 'question', 'answer', 'active'];
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function setId(int $id): void
    {
        $this->id = $id;
    }

    public function getFaqsCategoriesId(): ?int
    {
        return $this->faqsCategoriesId;
    }

    public function setFaqsCategoriesId(int $faqsCategoriesId): void
    {
        $this->faqsCategoriesId = $faqsCategoriesId;
    }

    public function getQuestion(): ?string
    {
        return $this->question;
    }

    public function setQuestion(string $question): void
    {
        $this->question = $question;
    }

    public function getAnswer(): ?string
    {
        return $this->answer;
    }

    public function setAnswer(string $answer): void
    {
        $this->answer = $answer;
    }

    public function getActive(): ?int
    {
        return $this->active;
    }

    public function setActive(int $active): void
    {
        $this->active = $active;
    }

    /**
     * Lista FAQs já com o nome da categoria.
     * $onlyActive = true  -> só FAQs ativas de categorias ativas (página inicial, pública)
     * $onlyActive = false -> tudo, inclusive inativas (painel do administrador)
     */
    public function listWithCategory(bool $onlyActive = false): array
    {
        $query = "SELECT f.id, f.faqs_categories_id, c.name AS category_name,
                         f.question, f.answer, f.active
                  FROM faqs f
                  INNER JOIN faqs_categories c ON c.id = f.faqs_categories_id";

        if ($onlyActive) {
            $query .= " WHERE f.active = 1 AND c.active = 1";
        }

        $query .= " ORDER BY c.id ASC, f.id ASC";

        try {
            $stmt = Connect::getInstance()->prepare($query);
            $stmt->execute();
            return $stmt->fetchAll();
        } catch (PDOException $e) {
            $this->errorMessage = $e->getMessage();
            return [];
        }
    }
}
