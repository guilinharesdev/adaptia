# NEON

**Neural Educational Optimization Network** é uma plataforma de estudos para ENEM e SAT com frontend React e TypeScript, API Flask e PostgreSQL.

## Desenvolvimento local

Use Node.js 20 ou superior e Python 3.12. Os comandos abaixo usam Bash e partem da raiz do projeto.

### API

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r adaptia_server/requirements.txt
python -m pip install pgserver==0.1.4
python -m flask --app adaptia_server.server init-db
python -m flask --app adaptia_server.server run --port 5000
```

O `pgserver` cria um PostgreSQL local em `adaptia_server/pgdata/`. Se já tiver um PostgreSQL, defina `DATABASE_URL` no ambiente antes de executar `init-db` e iniciar a API. Nesse caso, a instalação do `pgserver` é opcional. Use uma base de dados com permissão para criar as tabelas.

### Frontend

Em outro terminal, na raiz do projeto, execute:

```bash
npm ci
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). O Vite encaminha requisições `/api` ao Flask em `http://127.0.0.1:5000`. Se a API estiver em outra porta, defina `NEON_API_TARGET` ao iniciar o Vite.

## Build e execução com Flask

Com as dependências instaladas e o banco inicializado:

```bash
npm run build
source .venv/bin/activate
python -m flask --app adaptia_server.server run --port 5000
```

Abra [http://localhost:5000](http://localhost:5000). O Flask serve os arquivos de `dist/`, as rotas do React e a API no mesmo endereço. A rota `/api/ping` verifica se a API está respondendo.

Inclua `adaptia_server/question_keys.json` no pacote do backend. O build gera
esse arquivo a partir do banco de questões da mesma versão do frontend para
conferir as respostas e calcular XP e medalhas.

Sirva o frontend e `/api` sob o mesmo endereço público. Em produção, use HTTPS e defina
`NEON_SECURE_COOKIES=1`. Atrás de um proxy reverso controlado pela hospedagem,
defina `NEON_TRUSTED_PROXIES` com o número exato de proxies que acrescentam
o IP do cliente em `X-Forwarded-For`. O padrão usa o IP da conexão direta.
As variáveis legadas com prefixo `ADAPTIA_` continuam aceitas nos deploys existentes.

## Atualização do banco

Em um banco já em uso, execute `python -m flask --app adaptia_server.server init-db`
antes de subir a versão. O comando cria as estruturas necessárias e preserva
as contas e o progresso. A atualização que introduziu cookies encerra as sessões
de login antigas. As sessões de estudo anteriores à verificação de respostas
continuam disponíveis no histórico, sem efeito retroativo no ranking.
O ranking geral preserva o XP existente. Os rankings semanal e mensal e o
histórico diário contam o XP registrado após a introdução de `competition_daily_xp`.
Os períodos usam UTC, com a semana começando na segunda-feira.
O placar de temporadas é separado do XP geral. Cada mês UTC começa do zero
e cada questão distinta acertada em uma sessão verificada vale 10 pontos
naquele mês. A tela Ranking permite consultar temporadas anteriores quando
elas já tiverem recebido pontos. A contagem começa após esta atualização.

## Painel administrativo

Depois de atualizar o banco com `init-db`, autorize uma conta existente pelo
ambiente que aponta para o PostgreSQL da NEON:

```bash
python -m flask --app adaptia_server.server admin-access grant seu-email@exemplo.com
```

Se estiver usando o editor SQL do Neon, confira primeiro se a consulta encontra
a sua conta e só então execute a concessão, substituindo o endereço de exemplo:

```sql
SELECT id, email FROM users WHERE lower(email) = 'seu-email@exemplo.com';

INSERT INTO admin_accounts (user_id)
SELECT id FROM users WHERE lower(email) = 'seu-email@exemplo.com'
ON CONFLICT DO NOTHING;
```

Recarregue a plataforma para ver **Administração** no menu. Para remover o
acesso, use o mesmo comando Flask com `revoke` no lugar de `grant`. O painel
mostra métricas agregadas e o catálogo de validação em modo de consulta.

## E-mails de conta

Para habilitar recuperação de senha e confirmação de e-mail, configure no
Render `NEON_PUBLIC_URL` com a URL HTTPS pública, `NEON_MAIL_FROM` com um
remetente de domínio verificado e `RESEND_API_KEY` com uma chave de envio.
O `init-db` cria a tabela de links. A confirmação é opcional para entrar na
plataforma e pode ser solicitada novamente pelo perfil.

## Testes de ponta a ponta

Instale o Chrome ou Chromium e o `pgserver` conforme a seção de desenvolvimento.
Com o ambiente virtual Python ativado e Node.js 22 ou superior, execute:

```bash
npm test
```

O comando compila o frontend, inicializa um PostgreSQL temporário e abre um
perfil descartável do navegador. Os testes usam portas locais e passam pela API
e pelas páginas do build. Também verificam isolamento por conta e reenvio
simultâneo da mesma sessão. Defina `CHROME_BIN` se o navegador estiver instalado
com outro nome ou fora do PATH.

Se já tiver compilado o frontend, use `python -B tests/run_e2e.py` para rodar
somente a verificação da API e do navegador.
