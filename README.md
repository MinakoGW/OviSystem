#  OviSystem — Sistema de Gerenciamento de Rebanhos Ovinos

O **OviSystem** é um sistema web desenvolvido como protótipo acadêmico, com o objetivo de facilitar o gerenciamento de rebanhos ovinos, especialmente em propriedades rurais de pequeno e médio porte.

A aplicação centraliza informações sobre os animais, permitindo organizar rebanhos por lotes, cadastrar características individuais, armazenar fotografias e acompanhar o histórico veterinário e reprodutivo dos ovinos.

O projeto busca oferecer uma solução acessível e organizada para auxiliar produtores rurais nas atividades de controle e gerenciamento da ovinocultura.

---

##  Objetivo do projeto

Desenvolver uma aplicação web que facilite o controle das informações de uma propriedade rural, reunindo em um único ambiente os dados cadastrais, sanitários e reprodutivos dos animais.

O sistema tem como público-alvo:

- **Ovinocultores:** criadores de ovinos responsáveis pelo gerenciamento de rebanhos em propriedades rurais.
- **Administradores:** responsáveis pelo gerenciamento dos usuários e pela administração da plataforma.

##  Funcionalidades

O OviSystem contempla os seguintes recursos:

###  Gerenciamento de usuários
- Cadastro de novas contas.
- Autenticação por e-mail e senha.
- Edição de informações pessoais e dados da propriedade.
- Alteração de senha.
- Upload e atualização da foto de perfil.
- Gerenciamento de usuários pelo administrador.
- Ativação e desativação de contas.
- Cadastro de novos administradores.

###  Gerenciamento de rebanhos
- Cadastro, edição, consulta e exclusão de lotes.
- Cadastro e gerenciamento individual dos ovinos.
- Registro de identificação, sexo, raça, pelagem e outras características.
- Filtragem de animais por identificação, sexo e cor do brinco.
- Associação de fotografias aos animais.
- Visualização de imagens em galeria.

###  Histórico veterinário
- Registro e consulta de vacinas.
- Controle de vermifugações.
- Registro de doenças.
- Cadastro de feridas e lesões.
- Registro de tratamentos veterinários.
- Edição e exclusão dos registros existentes.

###  Informações reprodutivas
- Registro de informações relacionadas à prenhez.
- Identificação dos progenitores.
- Acompanhamento genealógico simplificado dos animais.

###  Perguntas frequentes (FAQ)
- Cadastro de perguntas e respostas.
- Edição e desativação de perguntas.
- Criação e gerenciamento de categorias.
- Exibição das perguntas ativas na página inicial.

---

##  Tecnologias utilizadas

| Tecnologia | Aplicação |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização e responsividade |
| JavaScript | Interatividade e comunicação com a API |
| PHP 8.1 | Desenvolvimento do back-end |
| MySQL | Gerenciamento do banco de dados |
| PDO | Comunicação entre PHP e banco de dados |
| Composer | Gerenciamento de dependências PHP |
| CoffeeCode Router | Gerenciamento das rotas da API |
| Apache | Servidor web e reescrita de URLs |

---

##  Arquitetura do projeto

O back-end utiliza uma organização baseada no padrão **MVC (Model-View-Controller)**, separando as responsabilidades da aplicação.

- **Model:** responsável pela representação dos dados e comunicação com o banco de dados.
- **View:** responsável pela interface apresentada ao usuário.
- **Controller:** responsável por receber as requisições, executar as operações e retornar as respostas.

O front-end utiliza JavaScript para consumir a API desenvolvida em PHP, que retorna informações em formato JSON.

###  Estrutura de pastas

```text
OviSystem/
│
├── api/
│   ├── index.php
│   ├── .htaccess
│   ├── composer.json
│   ├── vendor/
│   └── source/
│       ├── Config/
│       ├── Controller/
│       ├── Core/
│       ├── Models/
│       └── Support/
│
├── data-base/
│   ├── db_ovisystem_script.sql
│   └── db_ovisystem_model.mwb
│
├── uploads/
│   ├── sheeps/
│   └── users/
│
├── views/
│   ├── assets/
│   │   ├── _common/
│   │   ├── admin/
│   │   ├── app/
│   │   └── public/
│   ├── admin-dashboard.html
│   ├── cadastro.html
│   ├── historico-veterinario.html
│   ├── login.html
│   ├── lotes.html
│   └── perfil.html
│
├── index.html
└── README.md
```

---

##  Como instalar e executar o projeto

Para executar o OviSystem localmente, é necessário configurar um servidor Apache com PHP e MySQL.

O procedimento abaixo utiliza o **WAMP Server** como ambiente de desenvolvimento.

### 1. Pré-requisitos

Antes de iniciar, instale:

- WAMP Server com PHP 8.1 e MySQL.
- Navegador atualizado.
- Composer (opcional, caso seja necessário reinstalar as dependências).

Também é necessário que as extensões PHP `PDO` e `pdo_mysql` estejam habilitadas.

### 2. Clonar ou baixar o projeto

Clone o repositório utilizando:

```bash
git clone https://github.com/MinakoGW/OviSystem.git
```

Outra opção é acessar o repositório no GitHub e selecionar:

**Code → Download ZIP**

Após baixar, extraia os arquivos.

### 3. Configurar o WAMP

Localize a pasta de instalação do WAMP e abra o diretório:

```text
C:\wamp64\www\
```

Coloque a pasta `OviSystem` diretamente dentro desse diretório.

A estrutura deverá ficar assim:

```text
C:\wamp64\www\OviSystem\
```

**Importante:** mantenha o nome da pasta como `OviSystem`, pois a configuração atual do projeto utiliza esse caminho nas URLs.

### 4. Iniciar os serviços

Abra o WAMP Server e aguarde os serviços do Apache e MySQL iniciarem.

Verifique se o ícone do WAMP está verde, indicando que os serviços estão funcionando.

Também verifique se o módulo `rewrite_module` do Apache está habilitado, pois ele é utilizado pelas regras de reescrita de URLs do arquivo `.htaccess`.

### 5. Configurar o banco de dados

Com o WAMP em execução, abra o phpMyAdmin pelo navegador:

```text
http://localhost/phpmyadmin/
```

Entre no phpMyAdmin utilizando as credenciais configuradas no seu MySQL.

Em seguida:

1. Crie um banco de dados chamado `db_ovisystem`.
2. Acesse o banco criado.
3. Entre na opção **Importar**.
4. Selecione o arquivo:

```text
data-base/db_ovisystem_script.sql
```

5. Clique em **Importar** ou **Executar**.

Após a importação, as tabelas necessárias para o funcionamento do sistema estarão disponíveis no banco de dados.

### 6. Configurar a conexão com o banco

Abra o arquivo:

```text
api/source/Config/Config.php
```

Localize as configurações de conexão:

```php
const CONF_DB_HOST = "127.0.0.1";
const CONF_DB_NAME = "db_ovisystem";
const CONF_DB_USER = "root";
const CONF_DB_PORT = "3306";
const CONF_DB_PASS = '';
```

Caso necessário, altere o usuário, a senha e a porta de acordo com a configuração do MySQL instalado na máquina.

Mantenha o nome do banco como `db_ovisystem`, caso tenha utilizado o procedimento anterior.

### 7. Verificar a configuração da API

O endereço-base utilizado atualmente pelo projeto está definido em:

```text
api/source/Config/Config.php
```

As configurações atuais são:

```php
const CONF_URL_BASE = "http://localhost/OviSystem";
const CONF_URL_TEST = "http://localhost/OviSystem";
```

Para utilizar a instalação padrão descrita neste README, mantenha essas configurações.

Se a pasta do projeto estiver em outro endereço, será necessário ajustar as URLs-base e os endereços utilizados pelo JavaScript para consumir a API.

O arquivo `.htaccess`, localizado na pasta da API, também deve ser mantido para que as rotas funcionem corretamente.

### 8. Dependências do Composer

O projeto já possui a pasta `vendor`, contendo as dependências PHP utilizadas pela aplicação.

Caso seja necessário reinstalá-las, abra um terminal dentro da pasta `api` e execute:

```bash
composer install
```

O Composer utilizará o arquivo `composer.json` para instalar as dependências necessárias.

### 9. Executar o sistema

Após concluir as configurações, abra o navegador e acesse:

```text
http://localhost/OviSystem/
```

A página inicial do OviSystem será exibida.

A partir dela, será possível acessar as páginas de cadastro e autenticação e utilizar as funcionalidades disponíveis de acordo com o perfil de acesso.

---

## ⚙️ Funcionamento da aplicação

O fluxo de comunicação do sistema ocorre da seguinte maneira:

1. O usuário acessa a interface pelo navegador.
2. O JavaScript realiza requisições HTTP para a API.
3. O Apache direciona as requisições para o ponto de entrada da API.
4. O roteador identifica a rota solicitada e encaminha a requisição ao Controller correspondente.
5. O Controller executa as operações necessárias utilizando os Models.
6. Os Models realizam a comunicação com o banco de dados MySQL.
7. A API retorna uma resposta em JSON.
8. O JavaScript processa a resposta e atualiza a interface.

---

##  Observações

- O OviSystem é um protótipo acadêmico que foi inicialmente desenvolvido no contexto da matéria de Programação Web II, como projeto principal do ano, sendo assim houve pequenas contribuições da minha dupla, Enrico Garcia Alvares.
No entanto, durante o ano quem foi o desenvolvedor principal e responsável pelo Ovisystem fui eu, enquanto minha dupla focava na versão mobile para a disciplina de Programação para Dispositivos Móveis, sendo que recebi autorização para segui desenvolvendo o projeto
sozinho e para utilizá-lo como projeto final do Programa de Formação Acelerada Bolsa Futuro Digital — Curso de Desenvolvimento Front-end. 
- A aplicação utiliza um ambiente local de desenvolvimento baseado em Apache, PHP e MySQL.
- O primeiro administrador é cadastrado pela tela de cadastro normal, mas após isso não será mais possível cadastrar assim sendo um usuário comum, apenas o administrador original ou demais administradores
podem cadastrar novos admins. Caso necessário, o comando para inserir o primeiro administrador manualmente está no db_ovisystem_script.
- Para executar o sistema em outro computador, é necessário realizar as configurações descritas neste documento.
- As configurações de conexão com o banco e os endereços da API devem corresponder ao ambiente utilizado.
- A disponibilização em um servidor de produção exige configurações adicionais de segurança e ambiente.

---

##  Repositório

**GitHub:** https://github.com/MinakoGW/OviSystem

---

Desenvolvido como projeto acadêmico no contexto do Programa de Formação Acelerada Bolsa Futuro Digital — Curso de Desenvolvimento Front-end.
