<?php

namespace Source\Models;
use PDO;
use PDOException;
use Source\Core\Model;
use Source\Core\Connect;

class Sheep extends Model
{
    private ?int $id;
    private ?int $flocksId;
    private ?int $motherId;
    private ?int $fatherId;
    private ?int $number;
    private ?string $eartag;
    private ?int $sex; //não esquecer de trocar de varchar para tinyInt o sex
    private ?int $pregnancy;
    private ?string $birthDate; // coluna do banco: birthdate (sem underscore)
    private ?string $breed;
    private ?int $active;

    public function __construct(?int $id = null, ?int $flocksId = null, ?int $motherId = null, ?int $fatherId = null, ?int $number = null, ?string $eartag = null, ?int $sex = null, ?int $pregnancy = null, ?string $birthDate = null, ?string $breed = null, ?int $active = 1)
    {
        $this->id = $id;
        $this->flocksId = $flocksId;
        $this->motherId = $motherId;
        $this->fatherId = $fatherId;
        $this->number = $number;
        $this->eartag = $eartag;
        $this->sex = $sex;
        $this->pregnancy = $pregnancy;
        $this->birthDate = $birthDate;
        $this->breed = $breed;
        $this->active = $active;

        $this->table = "sheeps";
        $this->primaryKey = "id";
        $this->fillable = ["flocksId", "motherId", "fatherId", "number", "eartag", "sex", "pregnancy", "birthDate", "breed", "active"];
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function setId($id): void
    {
        $this->id = $id;
    }

    public function getFlocksId(): ?int
    {
        return $this->flocksId;
    }

    public function setFlocksId($flocksId): void
    {
        $this->flocksId = $flocksId;
    }

    public function getMotherId(): ?int
    {
        return $this->motherId;
    }

    public function setMotherId($motherId): void
    {
        $this->motherId = $motherId;
    }

    public function getFatherId(): ?int
    {
        return $this->fatherId;
    }

    public function setFatherId($fatherId): void
    {
        $this->fatherId = $fatherId;
    }

    public function getNumber(): ?int
    {
        return $this->number;
    }

    public function setNumber($number): void
    {
        $this->number = $number;
    }

    public function getEartag(): ?string
    {
        return $this->eartag;
    }

    public function setEartag($eartag): void
    {
        $this->eartag = $eartag;
    }

    public function getSex(): ?int
    {
        return $this->sex;
    }

    public function setSex($sex): void
    {
        $this->sex = $sex;
    }

    public function getPregnancy(): ?int
    {
        return $this->pregnancy;
    }

    public function setPregnancy($pregnancy): void
    {
        $this->pregnancy = $pregnancy;
    }

    public function getBirthDate(): ?string
    {
        return $this->birthDate;
    }

    public function setBirthDate($birthDate): void
    {
        $this->birthDate = $birthDate;
    }

    public function getBreed(): ?string
    {
        return $this->breed;
    }

    public function setBreed($breed): void
    {
        $this->breed = $breed;
    }

    public function getActive(): ?int
    {
        return $this->active;
    }

    public function setActive($active): void
    {
        $this->active = $active;
    }

    /**
     * O banco utiliza a coluna "birthdate" (sem underscore), enquanto
     * o padrão camelCase -> snake_case do Model gera "birth_date".
     */
    protected function extractPayloadFromGetters(): array
    {
        $payload = parent::extractPayloadFromGetters();

        if (array_key_exists("birth_date", $payload)) {
            $payload["birthdate"] = $payload["birth_date"];
            unset($payload["birth_date"]);
        }

        return $payload;
    }

    /**
     * Expressão SQL que resolve qual foto aparece no card da ovelha `s`:
     *  - cover_color_only = 1               -> nenhuma (só a cor do brinco)
     *  - cover_image_id válido e da ovelha  -> a foto escolhida
     *  - caso contrário                     -> a primeira foto (NULL se não houver nenhuma)
     */
    private const COVER_ID_EXPR = "CASE WHEN s.cover_color_only = 1 THEN NULL ELSE COALESCE(
            (SELECT c.id FROM sheep_images c WHERE c.id = s.cover_image_id AND c.sheeps_id = s.id),
            (SELECT f.id FROM sheep_images f WHERE f.sheeps_id = s.id ORDER BY f.position ASC, f.id ASC LIMIT 1)
        ) END";

    /**
     * Ovelhas ativas de um lote com a foto do card já resolvida.
     * Devolve todas as colunas de sheeps + cover_id e cover_image_path (NULL = sem foto).
     */
    public function selectByFlockWithCover(int $flockId): array
    {
        try {
            $sql = "SELECT t.*, i.image_path AS cover_image_path
                    FROM (
                        SELECT s.*, " . self::COVER_ID_EXPR . " AS cover_id
                        FROM {$this->table} s
                        WHERE s.flocks_id = :flocks_id AND s.active = 1
                    ) t
                    LEFT JOIN sheep_images i ON i.id = t.cover_id
                    ORDER BY t.id ASC";

            $stmt = Connect::getInstance()->prepare($sql);
            $stmt->bindValue(':flocks_id', $flockId, PDO::PARAM_INT);
            $stmt->execute();

            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $exception) {
            $this->errorMessage = $exception->getMessage();
            return [];
        }
    }

    /** Id da foto que aparece hoje no card da ovelha (null = só a cor do brinco). */
    public function selectCoverImageId(int $sheepId): ?int
    {
        try {
            $sql = "SELECT " . self::COVER_ID_EXPR . " AS cover_id
                    FROM {$this->table} s
                    WHERE s.id = :id
                    LIMIT 1";

            $stmt = Connect::getInstance()->prepare($sql);
            $stmt->bindValue(':id', $sheepId, PDO::PARAM_INT);
            $stmt->execute();
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            return ($row && $row['cover_id'] !== null) ? (int) $row['cover_id'] : null;
        } catch (PDOException $exception) {
            $this->errorMessage = $exception->getMessage();
            return null;
        }
    }

    /**
     * Grava a escolha do card: uma foto específica, só a cor do brinco, ou o padrão
     * ($imageId = null e $colorOnly = false -> primeira foto). Não usa updateById()
     * porque salvar o mesmo valor duas vezes é um sucesso, não um erro.
     */
    public function setCover(int $sheepId, ?int $imageId, bool $colorOnly): bool
    {
        try {
            $sql = "UPDATE {$this->table}
                    SET cover_image_id = :image_id, cover_color_only = :color_only
                    WHERE id = :id";

            $stmt = Connect::getInstance()->prepare($sql);
            if ($imageId === null) {
                $stmt->bindValue(':image_id', null, PDO::PARAM_NULL);
            } else {
                $stmt->bindValue(':image_id', $imageId, PDO::PARAM_INT);
            }
            $stmt->bindValue(':color_only', $colorOnly ? 1 : 0, PDO::PARAM_INT);
            $stmt->bindValue(':id', $sheepId, PDO::PARAM_INT);
            $stmt->execute();

            return true;
        } catch (PDOException $exception) {
            $this->errorMessage = $exception->getMessage();
            return false;
        }
    }

    /**
     * Chamado depois que uma foto é removida:
     *  - se era a foto escolhida para o card, a escolha é apagada (volta ao padrão);
     *  - se a ovelha ficou sem nenhuma foto, "só a cor" também é zerado, para que a
     *    próxima foto enviada volte a ser a foto do card automaticamente.
     */
    public function releaseCoverAfterImageRemoved(int $sheepId, int $imageId): void
    {
        try {
            $pdo = Connect::getInstance();

            $stmt = $pdo->prepare("UPDATE {$this->table} SET cover_image_id = NULL
                                   WHERE id = :id AND cover_image_id = :image_id");
            $stmt->bindValue(':id', $sheepId, PDO::PARAM_INT);
            $stmt->bindValue(':image_id', $imageId, PDO::PARAM_INT);
            $stmt->execute();

            $stmt = $pdo->prepare("UPDATE {$this->table} SET cover_color_only = 0
                                   WHERE id = :id
                                     AND NOT EXISTS (SELECT 1 FROM sheep_images WHERE sheeps_id = :sheeps_id)");
            $stmt->bindValue(':id', $sheepId, PDO::PARAM_INT);
            $stmt->bindValue(':sheeps_id', $sheepId, PDO::PARAM_INT);
            $stmt->execute();
        } catch (PDOException $exception) {
            $this->errorMessage = $exception->getMessage();
            error_log("Falha ao atualizar a capa da ovelha {$sheepId}: " . $exception->getMessage());
        }
    }
}
