# Arquitetura

## Visão geral

```
            ┌──────────────┐        HTTPS/JSON         ┌──────────────────────┐
 Usuário ──▶│  Web (Vercel)│ ─────────────────────────▶│   API (Render)       │
            │ React + Vite │◀───────────────────────── │ Express + Prisma     │
            └──────────────┘   access token + cookie   │                      │
                                                       │  ┌────────────────┐  │      ┌───────────────┐
                                                       │  │ Scheduler cron │──┼─────▶│ Fontes públicas│
                                                       │  └────────────────┘  │      │ GitHub, Lever…│
                                                       └──────────┬───────────┘      └───────────────┘
                                                                  │
                                                          ┌───────▼────────┐
                                                          │ PostgreSQL Neon│
                                                          └────────────────┘
```

## Back-end (`apps/api`)

Organização por **módulos de domínio** (`modules/<dominio>/*.routes.ts`, `*.service.ts`, `*.schemas.ts`). Middlewares transversais ficam em `middleware/`.

### Pipeline de coleta

```
Conector.fetchJobs()  →  RawJob[]
      │
normalizeRawJob()     →  sanitiza texto, classifica senioridade/tecnologias/modalidade/local,
      │                  descarta pleno/sênior, fora do Brasil, links inseguros e expiradas
      │
syncConnector()       →  upsert por (fonte, externalId) · detecção de duplicata por fingerprint
      │                  · expiração de vagas não vistas há N dias
      │
expireJobs()          →  expiresAt vencido · idade máxima (JOB_MAX_AGE_DAYS) · indicações comunitárias antigas
      │
checkJobLinks()       →  verifica o link oficial (404/410, redirecionamento genérico, aviso de vaga encerrada)
      │
notifyAlertsForJobs() →  gera notificações para alertas compatíveis
```

- **Conectores** implementam `JobSourceConnector` e são habilitados por variáveis de ambiente (`sources/registry.ts`).
- **Fontes rodam em sequência**, com retry exponencial, timeout e User-Agent identificável — para respeitar limites.
- **Falhas são isoladas**: uma fonte com erro não expira as vagas dela nem interrompe as demais; cada execução é registrada em `SyncRun`.
- **Disponibilidade**: issue fechada no GitHub encerra a vaga na hora; vagas com mais de `JOB_MAX_AGE_DAYS` expiram; o link oficial é reverificado a cada `LINK_CHECK_INTERVAL_HOURS`; com `REPORTS_TO_HIDE` reports da comunidade a vaga sai do ar (suspeita de golpe sai na hora). O motivo fica em `Job.closedReason` e só vagas expiradas por `STALE` podem voltar automaticamente.
- **Duplicidade**: `jobFingerprint` normaliza empresa (remove “Ltda”, “Tecnologia”…), título (remove ruído, ordena tokens) e cidade, e gera SHA-1. Vagas de outra fonte com a mesma impressão entram como `DUPLICATE`.
- **Agendamento**: `node-cron` dentro da API (`SYNC_CRON`, padrão a cada 6h) e, ao iniciar, uma sincronização imediata se a última tiver mais de 6h (`SYNC_ON_BOOT`). Alternativa externa: `npm run sync:prod` (Render Cron Job / GitHub Actions).

### Ciclo de vida da vaga

```
PENDING ──approve──▶ APPROVED ──(expiração)──▶ EXPIRED ──(reaparece na fonte)──▶ APPROVED
   │                    │
   └──reject──▶ REJECTED └──mark-duplicate──▶ DUPLICATE
```

Vagas de fontes autorizadas entram como `APPROVED`; indicações da comunidade entram como `PENDING`.

### Autenticação

- `POST /auth/login` retorna um **access token JWT (15 min)** no corpo e define um **refresh token opaco** em cookie `httpOnly` (`SameSite=None; Secure` em produção, pois Web e API ficam em domínios distintos).
- O refresh token é persistido apenas como **HMAC-SHA256**. Cada uso o **rotaciona**; o reuso de um token revogado revoga todas as sessões do usuário.
- `POST /auth/refresh` exige o cabeçalho `X-Requested-With: devradar`, bloqueando POSTs cross-site via formulário.
- O front guarda o access token **somente em memória**.

## Front-end (`apps/web`)

- **Rotas** com code-splitting (`React.lazy`) — a página inicial e a listagem carregam primeiro.
- **Dados** com TanStack Query (cache, `keepPreviousData` na paginação, invalidação após mutações).
- **Estado de filtros na URL** — buscas são compartilháveis e o botão “voltar” funciona.
- **Design system** em `components/ui` (Button, Badge, Chip, Field, States, Logo) sobre tokens CSS (`--bg`, `--fg`, `--border`) que alternam entre claro e escuro.
- **Acessibilidade**: link “pular para o conteúdo”, foco visível, `aria-*` em controles, `prefers-reduced-motion` respeitado (CSS e `MotionConfig`).

## Identidade visual

| Token | Valor | Uso |
| --- | --- | --- |
| Azul elétrico `volt-500` | `#2f5bff` | Ação primária, dados, foco |
| Violeta `violet-500` | `#8b6cff` | Destaques: “sem experiência”, notificações, o *blip* do radar |
| Preto `ink-950` | `#08090b` | Fundo escuro, texto |
| Branco | `#ffffff` | Fundo claro |
| Display | Space Grotesk | Títulos e números |
| Texto | Inter | Interface e leitura |

O símbolo combina anéis de radar abertos no quadrante do feixe de varredura (azul elétrico) e um *blip* violeta — a oportunidade detectada. Os anéis usam a cor do texto, então a marca se adapta aos modos claro e escuro. Arquivos: `apps/web/public/brand/` (`mark.svg`, `mark-dark.svg`, `mark-tile.svg` para ícones de app) e a prévia em `/brand/preview.html`. Wordmark: “devradar brasil” em Space Grotesk, caixa baixa.
