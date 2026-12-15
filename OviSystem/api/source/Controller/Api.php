<?php

namespace source\Controller;

use Source\Models\User;
use Source\Core\JWTToken;

class Api
{

protected $userAuthId = null;

    public function authToken (int $typeId): bool
    {

        $header = getallheaders();

        $token = $header["token"] ?? $header['Authorization'] ?? $header['authorization'] ?? null;

        if(!$token){
            return false;
        }

        if(str_starts_with($token, 'Bearer ')){
            $token = substr($token, 7);
        }

        $jwt = new JWTToken();

        $jwtToken = $jwt->decode($token);

        if(!$jwtToken){
            return false;
        }

        //var_dump($jwtToken->data->id, $jwtToken->data->email);
        $user = new User();
        if(!$user->permissionVerify($jwtToken->data->email, $typeId)){
            return false;
        }

        $this->userAuthId = $jwtToken->data->id;

        return true;

    }
    
    /** Autentica qualquer tipo de conta permitido (usuário comum ou administrador). */
    public function authTokenAny(): bool
    {
        $headers = function_exists("getallheaders") ? getallheaders() : [];
        $token = $headers["token"]
            ?? $headers["Authorization"]
            ?? $headers["authorization"]
            ?? ($_SERVER["HTTP_AUTHORIZATION"] ?? null);

        if (!$token) {
            return false;
        }

        if (str_starts_with($token, "Bearer ")) {
            $token = substr($token, 7);
        }

        $decoded = (new JWTToken())->decode(trim($token));
        if (!$decoded || empty($decoded->data->id) || empty($decoded->data->email)) {
            return false;
        }

        $typeId = (int) ($decoded->data->type_id ?? 0);
        if (!in_array($typeId, [1, 2], true)) {
            return false;
        }

        $user = new User();
        if (!$user->permissionVerify((string) $decoded->data->email, $typeId, (int) $decoded->data->id)) {
            return false;
        }

        $this->userAuthId = (int) $decoded->data->id;
        return true;
    }

    public function hello()
    {
        echo "Olá, mundo! Estamos com a API funcionando, graças a Deus!";
    }

    protected function call (int $code, ?string $status = null, ?string $message = null, ?string $type = null): Api
    {
        http_response_code($code);
        if(!empty($status)){
            $this->response = [
                "code" => $code,
                "type" => $type,
                "status" => $status,
                "message" => (!empty($message) ? $message : null)
            ];
        }
        return $this;
    }

    protected function back(array | object $data = null): Api
    {
        header('Content-Type: application/json');
        if ($data) {
            $this->response["data"] = $data;
        }
        echo json_encode($this->response, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        return $this;
    }

}