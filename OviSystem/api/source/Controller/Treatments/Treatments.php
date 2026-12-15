<?php

namespace Source\Controller\Treatments;

use Source\Controller\Api;
use Source\Models\Flock;
use Source\Models\Sheep;
use Source\Models\Treatment\Treatment;

class Treatments extends Api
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

    private function response(Treatment $record): array
    {
        return [
            'id' => $record->getId(),
            'sheeps_id' => $record->getSheepsId(),
            'type' => $record->getType(),
            'start_date' => $record->getStartDate(),
            'end_date' => $record->getEndDate(),
            'medications' => $record->getMedications(),
            'dose_frequency' => $record->getDoseFrequency(),
            'veterinarian' => $record->getVeterinarian(),
            'observations' => $record->getObservations(),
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

        if (empty($data["type"] ?? null) || empty($data["start_date"] ?? null)) {
            $this->call(400, "bad_request", "Campos obrigatórios: type e start_date.", "error")->back();
            return;
        }

        $value = static fn(string $key) => isset($data[$key]) && $data[$key] !== ""
            ? (string) $data[$key]
            : null;

        $record = new Treatment(
            null, (int) $sheepId, $value("type"), $value("start_date"), $value("end_date"), $value("medications"), $value("dose_frequency"), $value("veterinarian"), $value("observations")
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

        $record = new Treatment();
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

        $recordId = filter_var($data["treatmentId"] ?? null, FILTER_VALIDATE_INT);
        if (!$recordId) {
            $this->call(400, "bad_request", "ID do registro inválido.", "error")->back();
            return;
        }

        if ((array_key_exists("type", $data) && empty($data["type"])) || (array_key_exists("start_date", $data) && empty($data["start_date"]))) {
            $this->call(400, "bad_request", "Os campos obrigatórios não podem ficar vazios.", "error")->back();
            return;
        }

        $record = new Treatment();
        if (!$record->selectById((int) $recordId)
            || (int) $record->getActive() !== 1
            || !$this->sheepIsOwned((int) $record->getSheepsId())) {
            $this->call(404, "not_found", "Registro não encontrado.", "error")->back();
            return;
        }

        if (array_key_exists("type", $data)) {
            $record->setType($data["type"] === "" ? null : (string) $data["type"]);
        }
        if (array_key_exists("start_date", $data)) {
            $record->setStartDate($data["start_date"] === "" ? null : (string) $data["start_date"]);
        }
        if (array_key_exists("end_date", $data)) {
            $record->setEndDate($data["end_date"] === "" ? null : (string) $data["end_date"]);
        }
        if (array_key_exists("medications", $data)) {
            $record->setMedications($data["medications"] === "" ? null : (string) $data["medications"]);
        }
        if (array_key_exists("dose_frequency", $data)) {
            $record->setDoseFrequency($data["dose_frequency"] === "" ? null : (string) $data["dose_frequency"]);
        }
        if (array_key_exists("veterinarian", $data)) {
            $record->setVeterinarian($data["veterinarian"] === "" ? null : (string) $data["veterinarian"]);
        }
        if (array_key_exists("observations", $data)) {
            $record->setObservations($data["observations"] === "" ? null : (string) $data["observations"]);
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

        $recordId = filter_var($data["treatmentId"] ?? null, FILTER_VALIDATE_INT);
        if (!$recordId) {
            $this->call(400, "bad_request", "ID do registro inválido.", "error")->back();
            return;
        }

        if ((array_key_exists("type", $data) && empty($data["type"])) || (array_key_exists("start_date", $data) && empty($data["start_date"]))) {
            $this->call(400, "bad_request", "Os campos obrigatórios não podem ficar vazios.", "error")->back();
            return;
        }

        $record = new Treatment();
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
