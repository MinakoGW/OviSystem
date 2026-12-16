<?php

namespace Source\Controller\Treatments;

use Source\Controller\Api;
use Source\Models\Flock;
use Source\Models\Sheep;
use Source\Models\Treatment\Deworming;

class Dewormings extends Api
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

    private function response(Deworming $record): array
    {
        return [
            'id' => $record->getId(),
            'sheeps_id' => $record->getSheepsId(),
            'vermifuge' => $record->getVermifuge(),
            'aplication_date' => $record->getAplicationDate(),
            'next_aplication' => $record->getNextAplication(),
            'dose' => $record->getDose(),
            'via' => $record->getVia(),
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

        if (empty($data["vermifuge"] ?? null) || empty($data["aplication_date"] ?? null)) {
            $this->call(400, "bad_request", "Campos obrigatórios: vermifuge e aplication_date.", "error")->back();
            return;
        }

        $value = static fn(string $key) => isset($data[$key]) && $data[$key] !== ""
            ? (string) $data[$key]
            : null;

        $record = new Deworming(
            null, (int) $sheepId, $value("vermifuge"), $value("aplication_date"), $value("next_aplication"), $value("dose"), $value("via"), $value("aplicator"), $value("observation")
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

        $record = new Deworming();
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

        $recordId = filter_var($data["dewormingId"] ?? null, FILTER_VALIDATE_INT);
        if (!$recordId) {
            $this->call(400, "bad_request", "ID do registro inválido.", "error")->back();
            return;
        }

        if ((array_key_exists("vermifuge", $data) && empty($data["vermifuge"])) || (array_key_exists("aplication_date", $data) && empty($data["aplication_date"]))) {
            $this->call(400, "bad_request", "Os campos obrigatórios não podem ficar vazios.", "error")->back();
            return;
        }

        $record = new Deworming();
        if (!$record->selectById((int) $recordId)
            || (int) $record->getActive() !== 1
            || !$this->sheepIsOwned((int) $record->getSheepsId())) {
            $this->call(404, "not_found", "Registro não encontrado.", "error")->back();
            return;
        }

        if (array_key_exists("vermifuge", $data)) {
            $record->setVermifuge($data["vermifuge"] === "" ? null : (string) $data["vermifuge"]);
        }
        if (array_key_exists("aplication_date", $data)) {
            $record->setAplicationDate($data["aplication_date"] === "" ? null : (string) $data["aplication_date"]);
        }
        if (array_key_exists("next_aplication", $data)) {
            $record->setNextAplication($data["next_aplication"] === "" ? null : (string) $data["next_aplication"]);
        }
        if (array_key_exists("dose", $data)) {
            $record->setDose($data["dose"] === "" ? null : (string) $data["dose"]);
        }
        if (array_key_exists("via", $data)) {
            $record->setVia($data["via"] === "" ? null : (string) $data["via"]);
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

        $recordId = filter_var($data["dewormingId"] ?? null, FILTER_VALIDATE_INT);
        if (!$recordId) {
            $this->call(400, "bad_request", "ID do registro inválido.", "error")->back();
            return;
        }

        if ((array_key_exists("vermifuge", $data) && empty($data["vermifuge"])) || (array_key_exists("aplication_date", $data) && empty($data["aplication_date"]))) {
            $this->call(400, "bad_request", "Os campos obrigatórios não podem ficar vazios.", "error")->back();
            return;
        }

        $record = new Deworming();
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
