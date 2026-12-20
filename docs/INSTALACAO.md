# Guia de instalação local

## Pré-requisitos

- Node.js **20 ou superior** (`node -v`)
- npm 10+
- PostgreSQL 14+ local **ou** Docker **ou** um banco gratuito no [Neon](https://neon.tech)

## 1. Clonar e instalar

```bash
git clone https://github.com/rafaelAzize/devradar-brasil.git
cd devradar-brasil
npm install
```

O `npm install` na raiz instala os dois apps (npm workspaces) e gera o Prisma Client.

## 2. Banco de dados

Opção A — Docker (apenas o banco):

```bash
docker compose up -d db
```

Opção B — Sem instalar nada (PGlite, Postgres em WebAssembly — só para desenvolvimento):

```bash
npm run dev:db -w @devradar/api   # deixe rodando em outro terminal
```

Use no `apps/api/.env`:
`DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?connection_limit=1&sslmode=disable&pgbouncer=true`
(o `pgbouncer=true` é necessário porque o PGlite compartilha uma única sessão entre conexões). Os dados ficam em `apps/api/.pglite`.

Opção C — Neon: crie um projeto e copie a connection string (`…?sslmode=require`).

## 3. Variáveis de ambiente

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Em `apps/api/.env`, ajuste ao menos:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET` e `JWT_REFRESH_SECRET` — gere com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_EMAIL` e `ADMIN_PASSWORD` — administrador inicial

## 4. Migrations, seed e primeira sincronização

```bash
npm run db:migrate -w @devradar/api
npm run db:seed -w @devradar/api
npm run sync -w @devradar/api
```

O seed cria apenas o administrador. As vagas vêm das fontes reais configuradas em `GITHUB_JOB_REPOS`, `GREENHOUSE_BOARDS`, `LEVER_COMPANIES` e `REMOTIVE_ENABLED`. Sem `GITHUB_TOKEN` a API do GitHub permite 60 requisições/hora — suficiente para desenvolvimento.

## 5. Rodar

```bash
npm run dev
```

- Web: http://localhost:5173 (o Vite encaminha `/api` para a API)
- API: http://localhost:4000 · saúde em `/health`

Entre com o administrador e acesse `/admin`.

## Tudo com Docker

```bash
docker compose up --build
```

Web em http://localhost:8080 e API em http://localhost:4000. As migrations rodam automaticamente na inicialização da API. Para criar o admin: `docker compose exec api npx tsx prisma/seed.ts` (com `ADMIN_EMAIL`/`ADMIN_PASSWORD` em `apps/api/.env`).

## Scripts úteis

| Comando | O que faz |
| --- | --- |
| `npm run dev` | API + Web em modo watch |
| `npm test` | Testes dos dois apps |
| `npm run typecheck` | Verificação de tipos |
| `npm run build` | Build de produção |
| `npm run sync -w @devradar/api` | Sincroniza fontes uma vez |
| `npx prisma studio` (em `apps/api`) | Interface visual do banco |

## Problemas comuns

- **`Variáveis de ambiente inválidas`** — a API valida o `.env` na inicialização; a mensagem indica qual variável falta.
- **`Can't reach database server`** — confira se o PostgreSQL está rodando e a `DATABASE_URL`.
- **Login não persiste ao recarregar** — o cookie de refresh usa o caminho `/api/auth`; em desenvolvimento acesse a Web pelo Vite (`:5173`) para que o proxy mantenha a mesma origem.
- **`HTTP 403` do GitHub na sincronização** — limite de requisições; defina `GITHUB_TOKEN` (token sem escopos já basta).
