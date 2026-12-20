# Documentação da API

Base: `/api` (local: `http://localhost:4000/api`). Respostas em JSON.

## Convenções

- **Autenticação:** `Authorization: Bearer <accessToken>`. O access token expira em 15 min; renove com `POST /auth/refresh` (cookie `httpOnly` + cabeçalho `X-Requested-With: devradar`).
- **Erros** seguem sempre o formato:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Dados inválidos", "details": [{ "path": "email", "message": "E-mail inválido" }] } }
```

| Status | Código | Quando |
| --- | --- | --- |
| 400 | `BAD_REQUEST` / `BAD_JSON` | Requisição malformada |
| 401 | `UNAUTHORIZED` | Sem token ou token inválido |
| 403 | `FORBIDDEN` | Perfil sem permissão |
| 404 | `NOT_FOUND` | Recurso inexistente |
| 409 | `CONFLICT` | Registro duplicado |
| 422 | `VALIDATION_ERROR` | Falha de validação (Zod) |
| 429 | `RATE_LIMITED` | Limite de requisições excedido |

- **Rate limits:** 120 req/min por IP (geral) · 20 req/15 min (login/cadastro) · 10 envios de vaga/hora.

## Saúde

`GET /health` → `{ "status": "ok", "database": "ok" }`

## Autenticação

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/auth/register` | `{ name, email, password }` → `{ user, accessToken }` + cookie |
| POST | `/auth/login` | `{ email, password }` → `{ user, accessToken }` + cookie |
| POST | `/auth/refresh` | Rotaciona o refresh token → `{ user, accessToken }` (204 se não houver sessão) |
| POST | `/auth/logout` | Revoga a sessão atual |
| GET | `/auth/me` | 🔒 Usuário autenticado |

Senha: mínimo 8 caracteres, com letras e números.

## Vagas

### `GET /jobs`

| Parâmetro | Tipo | Exemplo |
| --- | --- | --- |
| `q` | busca inteligente | `estágio react remoto em SP` |
| `technologies` | lista (slugs) | `react,typescript` |
| `seniority` | lista | `INTERNSHIP,TRAINEE,JUNIOR` |
| `workMode` | lista | `REMOTE,HYBRID,ONSITE` |
| `state` | UF | `SP` |
| `location` | texto | `Campinas` |
| `noExperience` | boolean | `true` |
| `sort` | `recent` \| `oldest` | `recent` |
| `page`, `pageSize` | inteiros (máx. 50) | `1`, `20` |

A busca `q` é interpretada: tecnologias, senioridade, modalidade, UF/cidade e “sem experiência” viram filtros; o restante vira busca textual. A interpretação volta em `meta.interpreted`.

```json
{
  "data": [{
    "id": "clx…", "slug": "estagio-front-end-acme-a1b2c3", "title": "Estágio Front-end", "company": "Acme",
    "seniority": "INTERNSHIP", "workMode": "REMOTE", "noExperience": true, "technologies": ["react"],
    "city": null, "state": null, "location": "Remoto",
    "applyUrl": "https://…", "sourceUrl": "https://…", "publishedAt": "2026-12-18T10:00:00.000Z",
    "origin": { "type": "source", "name": "GitHub · frontendbr/vagas", "url": "https://github.com/frontendbr/vagas/issues", "kind": "github-issues" },
    "isFavorite": false
  }],
  "meta": { "total": 42, "page": 1, "pageSize": 20, "totalPages": 3, "interpreted": { "…": "…" } }
}
```

### Demais rotas

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/jobs/:idOuSlug` | Detalhe da vaga (inclui `description` e `related`) |
| POST | `/jobs` | 🔒 Envio comunitário (entra como `PENDING`) |
| GET | `/jobs/mine/submissions` | 🔒 Minhas indicações e status |
| POST | `/jobs/:id/report` | 🔒 `{ reason: CLOSED\|BROKEN_LINK\|NOT_JUNIOR\|SCAM\|OTHER, note? }` — uma vez por usuário |

Corpo de `POST /jobs`: `{ title, company, description, seniority: INTERNSHIP|TRAINEE|JUNIOR, workMode, location?, technologies[], applyUrl, noExperience, salaryMin?, salaryMax?, expiresAt? }`.

## Favoritos 🔒

| Método | Rota |
| --- | --- |
| GET | `/favorites` |
| PUT | `/favorites/:jobId` |
| DELETE | `/favorites/:jobId` |

## Candidaturas 🔒

| Método | Rota | Corpo |
| --- | --- | --- |
| GET | `/applications` | — |
| POST | `/applications` | `{ jobId, status?, notes? }` (upsert) |
| PATCH | `/applications/:id` | `{ status?, notes? }` |
| DELETE | `/applications/:id` | — |

Status: `SAVED`, `APPLIED`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`.

## Alertas e notificações 🔒

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/alerts` | Lista alertas (máx. 10 por usuário) |
| POST | `/alerts` | `{ name, query?, technologies[], seniorities[], workModes[], location?, noExperienceOnly, active }` |
| PATCH | `/alerts/:id` | Atualização parcial |
| DELETE | `/alerts/:id` | Remove |
| GET | `/notifications` | Últimas 50 + `meta.unread` |
| POST | `/notifications/read-all` | Marca todas como lidas |

Notificações são geradas quando novas vagas aprovadas casam com alertas ativos (na sincronização ou na aprovação de indicações).

## Estatísticas e metadados

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/stats/overview` | Totais, por senioridade/modalidade/UF, top tecnologias e série de 30 dias (cache 5 min) |
| GET | `/meta/technologies` | Catálogo de tecnologias reconhecidas |
| GET | `/meta/states` | UFs |
| GET | `/meta/sources` | Fontes ativas e vagas por fonte |

## Administração 🔒 (MODERATOR+)

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/admin/summary` | MODERATOR | Contagem por status, usuários, execuções recentes |
| GET | `/admin/jobs?status=PENDING&page=1` | MODERATOR | Fila de moderação (`REPORTED` lista vagas com reports) |
| POST | `/admin/jobs/:id/review` | MODERATOR | `{ action: approve\|reject\|expire\|mark-duplicate, note?, duplicateOfId? }` |
| GET | `/admin/sources` | MODERATOR | Fontes e última execução |
| PATCH | `/admin/sources/:id` | ADMIN | `{ enabled }` |
| POST | `/admin/sync` | ADMIN | Dispara sincronização (202) |
| POST | `/admin/expire` | ADMIN | Expira vagas vencidas |
| GET | `/admin/users` | ADMIN | Lista usuários |
| PATCH | `/admin/users/:id/role` | ADMIN | `{ role }` |
