<?php

error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
// timezone para São Paulo América
date_default_timezone_set('America/Sao_Paulo');

ob_start();

require  __DIR__ . "/vendor/autoload.php";

// os headers abaixo são necessários para permitir o acesso a API por clientes externos ao domínio
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header('Access-Control-Allow-Credentials: true'); // Permitir credenciais

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

use CoffeeCode\Router\Router;
// localhost/acme-3am/api
$route = new Router(url("api"),":");

$route->namespace("Source\Controller");
// localhost/acme-3am/api/hello
$route->get("/hello", "Api:hello");

$route->group("/users");
$route->post("/register","Users:register"); // Registrar usuário comum
$route->post("/login","Users:auth"); // login de usuário comum
$route->put("/update","Users:update"); // update de usuário comum
$route->post("/register-admin","Users:registerAdmin"); // Criar admin (exige token de admin)
$route->post("/login-admin","Users:authAdmin"); // login de usuário admin
$route->put("/update-admin","Users:updateAdmin");
$route->post("/photo","Users:uploadPhoto");
$route->get("/me","Users:me"); // dados do usuário autenticado
$route->get("/","Users:listAll"); // (admin) lista usuários
$route->put("/{userId}/status","Users:setStatus"); // (admin) ativa/desativa usuário
$route->group(null);

$route->group("/faqs");
$route->get("/list", "Faqs\Faqs:listAll"); // (admin) todas as FAQs, inclusive inativas
$route->get("/active", "Faqs\Faqs:listActive"); // (público) FAQs ativas da página inicial
$route->get("/list/{faqId}", "Faqs\Faqs:listById");
$route->get("/category/{categoryId}","Faqs\Faqs:listByCategory");
$route->post("/", "Faqs\Faqs:insert"); // (admin)
$route->put("/{faqId}", "Faqs\Faqs:update"); // (admin)
$route->delete("/delete/{faqId}", "Faqs\Faqs:delete"); // (admin)
$route->group(null);

$route->group("/faqs-categories");
$route->get("/list", "faqs\FaqsCategories:listAll");
$route->get("/list/{categoryId}", "faqs\FaqsCategories:listById");
$route->post("/", "faqs\FaqsCategories:insert");
$route->put("/{categoryId}", "faqs\FaqsCategories:update");
$route->delete("/delete/{faqId}", "faqs\FaqsCategories:delete");
$route->group(null);

$route->group("/Flocks");
$route->post("/", "Flocks:insert");
$route->get("/", "Flocks:listAll");
$route->get("/{flockId}", "Flocks:listById");
$route->put("/{flockId}", "Flocks:update");
$route->delete("/delete/{flockId}", "Flocks:delete");
$route->group(null);

$route->group("/Sheeps");
$route->post("/", "Sheeps:insert");
$route->get("/", "Sheeps:listAll");
$route->get("/{sheepId}", "Sheeps:listById");
$route->put("/{sheepId}", "Sheeps:update");
$route->post("/{sheepId}/images", "SheepImages:insert");
$route->get("/{sheepId}/images", "SheepImages:listBySheep");
$route->delete("/{sheepId}/images/{imageId}", "SheepImages:delete");
$route->put("/{sheepId}/cover", "SheepImages:setCover"); // foto (ou só a cor do brinco) que aparece no card
$route->get("/flock/{flockId}", "Sheeps:listByFlock");
$route->group(null);

$route->group("/Vaccines");
$route->post("/", "Treatments\Vaccines:insert");
$route->get("/sheep/{sheepId}", "Treatments\Vaccines:listBySheep");
$route->put("/{vaccineId}", "Treatments\Vaccines:update");
$route->delete("/{vaccineId}", "Treatments\Vaccines:delete");
$route->group(null);

$route->group("/Dewormings");
$route->post("/", "Treatments\Dewormings:insert");
$route->get("/sheep/{sheepId}", "Treatments\Dewormings:listBySheep");
$route->put("/{dewormingId}", "Treatments\Dewormings:update");
$route->delete("/{dewormingId}", "Treatments\Dewormings:delete");
$route->group(null);

$route->group("/Diseases");
$route->post("/", "Treatments\Diseases:insert");
$route->get("/sheep/{sheepId}", "Treatments\Diseases:listBySheep");
$route->put("/{diseaseId}", "Treatments\Diseases:update");
$route->delete("/{diseaseId}", "Treatments\Diseases:delete");
$route->group(null);

$route->group("/Wounds");
$route->post("/", "Treatments\Wounds:insert");
$route->get("/sheep/{sheepId}", "Treatments\Wounds:listBySheep");
$route->put("/{woundId}", "Treatments\Wounds:update");
$route->delete("/{woundId}", "Treatments\Wounds:delete");
$route->group(null);

$route->group("/Treatments");
$route->post("/", "Treatments\Treatments:insert");
$route->get("/sheep/{sheepId}", "Treatments\Treatments:listBySheep");
$route->put("/{treatmentId}", "Treatments\Treatments:update");
$route->delete("/{treatmentId}", "Treatments\Treatments:delete");
$route->group(null);

$route->dispatch();

/** ERROR REDIRECT */
if ($route->error()) {
    header('Content-Type: application/json; charset=UTF-8');
    //http_response_code(404);

    echo json_encode([
        "code" => 404,
        "status" => "not_found",
        "message" => "URL não encontrada"
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

}

ob_end_flush();