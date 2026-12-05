# Documentação da autenticação

## 1. Visão geral

O Gerenciador de Estoque utiliza autenticação por nome de usuário e senha, com suporte a uma segunda etapa de verificação por TOTP (Time-based One-Time Password).

O processo utiliza:

- **Conhecimento:** nome de usuário e senha.
- **Posse:** código temporário gerado por um aplicativo autenticador, quando o usuário possui TOTP configurado.

Quando o TOTP está configurado, o acesso exige a validação das duas etapas. Caso contrário, a autenticação é concluída após a validação do nome de usuário e da senha.

O sistema utiliza sessões armazenadas no PostgreSQL para controlar o acesso às funcionalidades protegidas.



## 2. Fluxo de autenticação

O processo de autenticação começa com o envio do nome de usuário e da senha.

O sistema:

1. Normaliza o nome de usuário, removendo espaços nas extremidades e convertendo os caracteres para letras minúsculas.
2. Consulta o usuário cadastrado no banco de dados.
3. Verifica a senha utilizando a biblioteca Argon2.
4. Verifica se o usuário possui TOTP configurado.

A partir dessa verificação, existem dois caminhos possíveis.

### 2.1. Usuário com TOTP configurado

Quando o usuário possui TOTP configurado, o sistema:

1. Regenera o identificador da sessão.
2. Cria uma sessão temporária com duração de 5 minutos.
3. Armazena o identificador e o perfil do usuário como dados pendentes de autenticação.
4. Informa ao frontend que a próxima etapa é a verificação TOTP.

O usuário informa o código de seis dígitos gerado pelo aplicativo autenticador.

O sistema:

1. Verifica se existe uma sessão temporária válida.
2. Recupera o segredo TOTP armazenado de forma criptografada.
3. Descriptografa o segredo utilizando a chave configurada no ambiente.
4. Verifica se o código informado é válido.
5. Regenera o identificador da sessão, substituindo a sessão temporária por uma sessão autenticada.
6. Armazena o identificador e o perfil do usuário na nova sessão.

Após a validação, o usuário passa a ter acesso às funcionalidades protegidas do sistema.

### 2.2. Usuário sem TOTP configurado

Quando o usuário não possui TOTP configurado, o sistema conclui a autenticação após validar o nome de usuário e a senha.

Nesse caso, o sistema:

1. Regenera o identificador da sessão.
2. Cria uma sessão autenticada com duração de 5 horas.
3. Armazena o identificador e o perfil do usuário na sessão.
4. Informa ao frontend que o login foi concluído.

O usuário passa a ter acesso às funcionalidades protegidas sem precisar informar um código TOTP.

## 3. Proteção das credenciais

### 3.1. Senhas

As senhas dos usuários são armazenadas como hashes, utilizando a biblioteca Argon2 com o algoritmo Argon2id.

Durante o cadastro, o sistema gera o hash da senha antes de armazená-lo no banco de dados.

Durante o login, a senha informada é comparada com o hash armazenado por meio da função de verificação da biblioteca Argon2.

O sistema não armazena a senha original em texto puro no banco de dados.

### 3.2. Segredo TOTP

O segredo utilizado para gerar e validar os códigos TOTP precisa ser recuperado durante a autenticação. Por isso, ele é armazenado de forma criptografada, e não como um hash.

A criptografia utiliza o algoritmo AES-256-GCM, que oferece confidencialidade e verificação de integridade dos dados.

A chave de criptografia é fornecida pela variável de ambiente `TOTP_ENCRYPTION_KEY`, em formato Base64. Após a decodificação, a chave deve possuir exatamente 32 bytes, conforme exigido pelo algoritmo AES-256-GCM.

Durante a configuração inicial do administrador:

1. A aplicação gera um segredo TOTP.
2. Gera um vetor de inicialização (IV) aleatório de 12 bytes.
3. Criptografa o segredo utilizando AES-256-GCM.
4. Obtém a etiqueta de autenticação (Authentication Tag), utilizada para verificar a integridade dos dados.
5. Armazena o IV, a Authentication Tag e o segredo criptografado, codificados em Base64 e separados por dois-pontos.

Durante a autenticação, a aplicação recupera esses dados, utiliza a chave de criptografia para descriptografar o segredo e verifica o código TOTP informado pelo usuário.

## 4. Gerenciamento de sessões

O sistema utiliza `express-session` para gerenciar as sessões e `connect-pg-simple` para armazená-las no PostgreSQL.

Os registros das sessões são armazenados na tabela `sessoes`.


### 4.1. Duração das sessões

O sistema utiliza dois períodos diferentes:

| Etapa | Duração |

| Sessão temporária, após usuário e senha quando o TOTP está configurado | 5 minutos |
| Sessão autenticada, após a conclusão do login | 5 horas |

Quando o usuário possui TOTP configurado, a sessão temporária é utilizada exclusivamente para concluir a segunda etapa da autenticação.

Após a validação do código TOTP, essa sessão é regenerada e substituída por uma sessão autenticada.

Quando o usuário não possui TOTP configurado, a sessão autenticada é criada diretamente após a validação do nome de usuário e da senha.

A duração de cinco horas é contada a partir da conclusão da autenticação. O middleware `verificarAutenticacao` verifica esse período nas requisições às rotas protegidas. Quando o limite é atingido, a sessão é destruída e o cookie é removido.

A duração da sessão não é renovada a cada requisição.


### 4.2. Configurações do cookie

O cookie de sessão utiliza as seguintes configurações:

- `httpOnly`: impede que scripts executados no navegador acessem diretamente o cookie.
- `secure`: exige conexão HTTPS quando `NODE_ENV` está definido como `production`. Em ambiente de desenvolvimento, essa configuração permanece desativada.
- `sameSite: "lax"`: restringe o envio do cookie em determinadas requisições entre sites.
- `maxAge`: define a duração do cookie de acordo com a etapa da autenticação:
  - 5 minutos para sessões temporárias de autenticação TOTP.
  - 5 horas para sessões autenticadas.

O backend também utiliza `trust proxy` para reconhecer corretamente as informações de conexão quando está atrás de um proxy reverso.

Essas configurações ajudam a proteger a identificação da sessão durante a comunicação entre frontend e backend.


## 5. Proteção contra tentativas repetidas

As rotas de login, cadastro e verificação TOTP utilizam a biblioteca `express-rate-limit` para limitar a quantidade de requisições recebidas em determinados períodos.

| Operação | Limite | Período |
|---|---:|---:|
| Login | 5 tentativas | 15 minutos |
| Cadastro | 5 tentativas | 1 hora |
| Verificação TOTP | 5 tentativas | 5 minutos |

Nas operações de login e verificação TOTP, as requisições bem-sucedidas são desconsideradas na contagem.

No cadastro, todas as requisições são contabilizadas, independentemente do resultado.

Quando o limite é excedido, a API retorna HTTP `429 (Too Many Requests)`.

Essa proteção dificulta tentativas repetidas de descobrir credenciais, códigos válidos ou realizar cadastros excessivos.


## 6. Variáveis de ambiente

A aplicação utiliza variáveis de ambiente para configurar as sessões e proteger informações sensíveis relacionadas à autenticação.

| Variável | Finalidade |
|---|---|
| `SESSION_SECRET` | Chave obrigatória utilizada pelo `express-session` para assinar a identificação das sessões. |
| `TOTP_ENCRYPTION_KEY` | Chave utilizada para criptografar e descriptografar os segredos TOTP dos usuários que configuraram essa autenticação. |
| `NODE_ENV` | Define o ambiente de execução e influencia a configuração de segurança do cookie de sessão. |

A variável `SESSION_SECRET` precisa estar definida para que o servidor seja iniciado.

A chave `TOTP_ENCRYPTION_KEY` deve ser mantida em segredo e possuir o formato esperado pela aplicação: uma chave de 32 bytes codificada em Base64.

Essas informações não devem ser publicadas no repositório nem compartilhadas publicamente.

O arquivo `backend/.env.example` apresenta as variáveis utilizadas como referência para configurar o ambiente, sem expor as chaves reais.



## 7. Encerramento da sessão

O sistema disponibiliza a rota `POST /auth/logout`, responsável por encerrar a sessão atual.

Ao realizar o logout, o backend:

1. Destrói a sessão atual no armazenamento do servidor.
2. Remove o cookie `connect.sid` do navegador.
3. Retorna HTTP `200` quando o encerramento é concluído com sucesso.

Se ocorrer um erro ao destruir a sessão, a API retorna HTTP `500`.

Após o logout, o usuário precisa realizar novamente o login. Caso tenha configurado o TOTP, também precisará informar o código de autenticação para concluir o acesso.

O logout encerra apenas a sessão utilizada naquela requisição. Outras sessões do mesmo usuário, em outros navegadores ou dispositivos, não são encerradas automaticamente.



## 8. Decisões de segurança

O sistema adota as seguintes medidas para proteger as credenciais e controlar o acesso:

- Utilização do Argon2id para armazenar senhas como hashes.
- Suporte à autenticação TOTP como segundo fator opcional.
- Criptografia dos segredos TOTP com AES-256-GCM.
- Armazenamento das sessões no PostgreSQL.
- Regeneração da sessão durante o processo de autenticação.
- Utilização de cookies com as configurações `httpOnly`, `secure` e `sameSite`.
- Limitação de tentativas nas operações de login, cadastro e verificação TOTP.
- Expiração das sessões autenticadas após cinco horas.

## 9. Limitações da primeira versão

A primeira versão não possui funcionalidade de recuperação de acesso.

O TOTP é opcional: usuários que configurarem esse recurso precisarão informar o código durante o login. Para os demais, a autenticação é concluída após a validação do nome de usuário e da senha.

Funcionalidades adicionais de recuperação de acesso e gerenciamento do TOTP poderão ser avaliadas em versões futuras.
