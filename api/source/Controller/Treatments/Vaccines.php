<?php

namespace Source\Controller\Treatments;

use Source\Controller\Api;
use Source\Models\Flock;
use Source\Models\Sheep;
use Source\Models\Treatment\Vaccine;

class Vaccines extends Api
{
    private function sheepIsOwned(int $sheepId): bool
    {
        $sheep = new Sheep();
        if (!$sheep->selectById($sheepId) || (int) $sheep->getActive() !== 1) {
            return false;
        }

        $flock = new Flock();
        return $flock->selectById((int) $sheep->getFlocksId())
            && (int) $flock->getActive() === 1
            && (int) $flock->getUsersId() === (int) $this->userAuthId;
    }

    private function response(Vaccine $record): array
    {
        return [
            'id' => $record->getId(),
            'sheeps_id' => $record->getSheepsId(),
            'name' => $record->getName(),
            'aplication_date' => $record->getAplicationDate(),
            'dose' => $record->getDose(),
            'aplicator' => $record->getAplicator(),
            'observation' => $record->getObservation(),
            'active' => $record->getActive()
        ];
    }

    public function insert(array $data): void
    {
        $json = json_decode(file_get_contents("php://input"), true);
        $data = array_merge($data, is_array($json) ? $json : []);

        if (!$this->authToken(2)) {
            $this->call(401, "unauthorized", "Usuário não está autenticado.", "error")->back();
            return;
        }

        $sheepId = filter_var($data["sheeps_id"] ?? null, FILTER_VALIDATE_INT);
        if (!$sheepId || !$this->sheepIsOwned((int) $sheepId)) {
            $this->call(404, "not_found", "Ovelha não encontrada.", "error")->back();
            return;
        }

        if (empty($data["name"] ?? null) || empty($data["aplication_date"] ?? null)) {
            $this->call(400, "bad_request", "Campos obrigatórios: name e aplication_date.", "error")->back();
            return;
        }

        $value = static fn(string $key) => isset($data[$key]) && $data[$key] !== ""
            ? (string) $data[$key]
            : null;

        $record = new Vaccine(
            null, (int) $sheepId, $value("name"), $value("aplication_date"), $value("dose"), $value("aplicator"), $value("observation")
        );

        if (!$record->insert()) {
            $this->call(500, "internal_server_error", $record->getErrorMessage(), "error")->back();
            return;
        }

        $this->call(201, "success", "Registro inserido com sucesso.", "success")->back($this->response($record));
    }

    public function listBySheep(array $data): void
    {
        if (!$this->authToken(2)) {
            $this->call(401, "unauthorized", "Usuário não está autenticado.", "error")->back();
            return;
        }

        $sheepId = filter_var($data["sheepId"] ?? null, FILTER_VALIDATE_INT);
        if (!$sheepId || !$this->sheepIsOwned((int) $sheepId)) {
            $this->call(404, "not_found", "Ovelha não encontrada.", "error")->back();
            return;
        }

        $record = new Vaccine();
        $records = $record->selectAll(["sheeps_id = " . (int) $sheepId, "active = 1"]);
        $this->call(200, "success", "Registros encontrados.", "success")->back($records);
    }

    public function update(array $data): void
    {
        $json = json_decode(file_get_contents("php://input"), true);
        $data = array_merge($data, is_array($json) ? $json : []);

        if (!$this->authToken(2)) {
            $this->call(401, "unauthorized", "Usuário não está autenticado.", "error")->back();
            return;
        }

        $recordId = filter_var($data["vaccineId"] ?? null, FILTER_VALIDATE_INT);
        if (!$recordId) {
            $this->call(400, "bad_request", "ID do registro inválido.", "error")->back();
            return;
        }

        if ((array_key_exists("name", $data) && empty($data["name"])) || (array_key_exists("aplication_date", $data) && empty($data["aplication_date"]))) {
            $this->call(400, "bad_request", "Os campos obrigatórios não podem ficar vazios.", "error")->back();
            return;
        }

        $record = new Vaccine();
        if (!$record->selectById((int) $recordId)
            || (int) $record->getActive() !== 1
            || !$this->sheepIsOwned((int) $record->getSheepsId())) {
            $this->call(404, "not_found", "Registro não encontrado.", "error")->back();
            return;
        }

        if (array_key_exists("name", $data)) {
            $record->setName($data["name"] === "" ? null : (string) $data["name"]);
        }
        if (array_key_exists("aplication_date", $data)) {
            $record->setAplicationDate($data["aplication_date"] === "" ? null : (string) $data["aplication_date"]);
        }
        if (array_key_exists("dose", $data)) {
            $record->setDose($data["dose"] === "" ? null : (string) $data["dose"]);
        }
        if (array_key_exists("aplicator", $data)) {
            $record->setAplicator($data["aplicator"] === "" ? null : (string) $data["aplicator"]);
        }
        if (array_key_exists("observation", $data)) {
            $record->setObservation($data["observation"] === "" ? null : (string) $data["observation"]);
        }

        if (!$record->updateById((int) $recordId)
            && $record->getErrorMessage() !== "Registro não encontrado ou sem alterações.") {
            $this->call(500, "internal_server_error", $record->getErrorMessage(), "error")->back();
            return;
        }

        // O registro já foi carregado e validado acima; nenhuma alteração também é sucesso.
        $this->call(200, "success", "Registro atualizado com sucesso.", "success")->back($this->response($record));
    }

    public function delete(array $data): void
    {
        if (!$this->authToken(2)) {
            $this->call(401, "unauthorized", "Usuário não está autenticado.", "error")->back();
            return;
        }

        $recordId = filter_var($data["vaccineId"] ?? null, FILTER_VALIDATE_INT);
        if (!$recordId) {
            $this->call(400, "bad_request", "ID do registro inválido.", "error")->back();
            return;
        }

        if ((array_key_exists("name", $data) && empty($data["name"])) || (array_key_exists("aplication_date", $data) && empty($data["aplication_date"]))) {
            $this->call(400, "bad_request", "Os campos obrigatórios não podem ficar vazios.", "error")->back();
            return;
        }

        $record = new Vaccine();
        if (!$record->selectById((int) $recordId)
            || (int) $record->getActive() !== 1
            || !$this->sheepIsOwned((int) $record->getSheepsId())) {
            $this->call(404, "not_found", "Registro não encontrado.", "error")->back();
            return;
        }

        if (!$record->softDeleteById((int) $recordId)) {
            $this->call(500, "internal_server_error", $record->getErrorMessage(), "error")->back();
            return;
        }

        $this->call(200, "success", "Registro removido com sucesso.", "success")->back();
    }
}
