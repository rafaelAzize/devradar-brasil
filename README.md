<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg" />
  <img src="docs/logo.svg" width="84" height="84" alt="Logo do DevRadar Brasil" />
</picture>

# DevRadar Brasil

### Sua primeira vaga em tech, no radar.

Vagas de **estágio, trainee e júnior** em tecnologia, coletadas de fontes públicas e autorizadas,<br/>
classificadas automaticamente e reunidas em um só lugar. Open source, feito pela comunidade brasileira.

[![CI](https://github.com/rafaelAzize/devradar-brasil/actions/workflows/ci.yml/badge.svg)](https://github.com/rafaelAzize/devradar-brasil/actions/workflows/ci.yml)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-2f5bff.svg)](LICENSE)
[![PRs bem-vindos](https://img.shields.io/badge/PRs-bem--vindos-8b6cff.svg)](CONTRIBUTING.md)
![TypeScript](https://img.shields.io/badge/TypeScript-estrito-2f5bff?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-20+-08090b?logo=node.js&logoColor=white)

[**Funcionalidades**](#-funcionalidades) · [**Fontes**](#-de-onde-vêm-as-vagas) · [**Como funciona**](#-como-funciona) · [**Rodar localmente**](#-rodando-localmente) · [**API**](docs/API.md) · [**Roadmap**](ROADMAP.md)

<br/>

<img src="docs/screenshots/home.jpg" alt="Página inicial do DevRadar Brasil com a busca em linguagem natural e os números do radar" width="900" />

</div>

<br/>

## 💡 Por que o DevRadar existe

Quem está começando em tecnologia perde horas garimpando vagas espalhadas em dezenas de sites, e boa parte delas
pede "3 anos de experiência" para um cargo júnior. O DevRadar resolve isso com três ideias simples:

- **Um radar só para iniciantes.** Apenas estágio, trainee e júnior entram. Pleno e sênior ficam de fora.
- **Fontes reais e verificadas.** Nada de vagas fictícias: toda vaga mostra a origem, a data e o link oficial da empresa.
- **Vagas que saem do ar sozinhas.** Vaga encerrada na fonte, link quebrado ou vaga antiga: o radar se limpa automaticamente.

## ✨ Funcionalidades

<table>
<tr>
<td width="50%" valign="top">

### Para quem busca vaga
- 🔎 **Busca em linguagem natural**: *"estágio react remoto em SP sem experiência"*
- 🎛️ **Filtros** por tecnologia, senioridade, estado e modalidade
- ✨ Destaque para vagas que **não exigem experiência**
- 🔖 **Favoritos** e **acompanhamento de candidaturas** (kanban de status)
- 🔔 **Alertas personalizados** de novas vagas
- 📊 **Estatísticas** do mercado júnior por tecnologia
- 🔗 **Compartilhamento** no LinkedIn, X, WhatsApp e Telegram
- 🌗 Modo claro e escuro, responsivo, atalho <kbd>/</kbd> para buscar

</td>
<td width="50%" valign="top">

### Para a comunidade e a moderação
- 📨 **Indicação de vagas** pela comunidade, com fila de aprovação
- 🚩 **Reports** de vaga encerrada, link quebrado ou golpe
- 🛡️ **Painel administrativo**: aprovar, recusar, expirar, reportadas
- 🧬 **Detecção de duplicidades** entre fontes
- ⏱️ **Expiração automática** de vagas encerradas
- 📡 Saúde das **fontes e sincronizações**
- 👥 **Perfis** de usuário, moderador e administrador

</td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/vagas-escuro.jpg" alt="Lista de vagas no modo escuro, com filtros por senioridade, modalidade, estado e tecnologia" width="900" />
</div>

## 📡 De onde vêm as vagas

Só usamos **APIs públicas e fontes autorizadas**, respeitando os termos de cada uma. Sem scraping, sem APIs internas.

| Fonte | O que traz | Exemplos configurados |
| --- | --- | --- |
| **GitHub Issues** | Repositórios comunitários onde empresas publicam vagas | `frontendbr/vagas` · `backend-br/vagas` · `react-brasil/vagas` · `soujava/vagas-java` · `dotnetdevbr/vagas` · `nodejsdevbr/vagas` · `CocoaHeadsBrasil/vagas` |
| **Greenhouse** | Páginas de carreira de empresas | QuintoAndar · Stone · C6 Bank · Inter · XP Inc. · BTG Pactual · Wildlife · Wellhub |
| **SmartRecruiters** | Páginas de carreira, filtradas para o Brasil | Bosch · Experian |
| **Lever · Ashby · Workable · Recruitee** | Conectores prontos para qualquer empresa que use esses sistemas | basta adicionar o identificador |
| **Remotive** | Vagas remotas internacionais abertas ao Brasil | opcional, com atribuição |

Sistemas de recrutamento trazem vagas de todas as áreas, então o radar só aceita **cargos de tecnologia** vindos deles.
Lista completa, filtros e como sugerir uma empresa: [**docs/FONTES.md**](docs/FONTES.md).

## ⚙️ Como funciona

```mermaid
flowchart LR
    subgraph Fontes
      A[GitHub Issues]
      B[Greenhouse · Lever · Ashby]
      C[SmartRecruiters · Workable · Recruitee]
      D[Indicações da comunidade]
    end
    A & B & C --> E[Conectores]
    E --> F[Normalização<br/>senioridade · tecnologias · local · sem experiência]
    F --> G[Deduplicação]
    G --> H[(PostgreSQL)]
    D --> M[Moderação] --> H
    H --> I[API REST]
    I --> J[Web app]
    H --> K[Alertas e notificações]
    L[Agendador a cada 6h] -.-> E
    L -.-> N[Checagem de disponibilidade<br/>issue fechada · link quebrado · idade · reports] -.-> H
```

1. **Coleta.** A cada 6 horas (e ao iniciar, se estiver atrasado) cada conector busca as vagas da sua fonte.
2. **Classificação.** O texto é sanitizado e cada vaga recebe senioridade, tecnologias, modalidade, estado e o selo *sem experiência*.
3. **Limpeza.** Duplicadas entre fontes são agrupadas; vagas encerradas na fonte, com link indisponível ou antigas saem do ar.
4. **Entrega.** A API serve a busca e as estatísticas, e os alertas avisam quem está esperando por aquela vaga.

## 🧱 Stack

| Camada | Tecnologias |
| --- | --- |
| **Front-end** | React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · Lucide · TanStack Query |
| **Back-end** | Node.js 20 · Express 5 · TypeScript · Prisma · Zod · node-cron · Pino |
| **Banco** | PostgreSQL ([Neon](https://neon.tech) em produção, [PGlite](https://pglite.dev) ou Docker no desenvolvimento) |
| **Qualidade** | Vitest · Supertest · Testing Library · GitHub Actions |
| **Infra** | Vercel (web) · Render (API) · Docker Compose |

<details>
<summary><strong>Estrutura de pastas</strong></summary>

```
devradar/
├── apps/
│   ├── api/                 # Node.js + Express + TypeScript + Prisma
│   │   ├── prisma/          # schema, migrations e seed
│   │   └── src/
│   │       ├── config/      # variáveis de ambiente validadas com Zod
│   │       ├── middleware/  # auth, validação, rate limit, erros
│   │       ├── modules/     # auth, jobs, favorites, applications, alerts, admin, stats…
│   │       ├── sources/     # conectores, classificação, deduplicação, disponibilidade e sincronização
│   │       └── scripts/     # sync avulso, dry-run e banco de desenvolvimento
│   └── web/                 # React + Vite + TypeScript + Tailwind + Framer Motion
│       ├── public/brand/    # logo e ícones
│       └── src/
│           ├── components/  # ui, layout, jobs, charts
│           ├── pages/       # rotas (code-splitting)
│           ├── hooks/       # TanStack Query
│           └── context/     # auth, tema, toasts
├── docs/                    # API, instalação, arquitetura, fontes e deploy
└── docker-compose.yml
```

Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).
</details>

## 🚀 Rodando localmente

**Pré-requisito:** Node.js 20+. Não precisa instalar PostgreSQL: o projeto traz um banco de desenvolvimento embutido.

```bash
git clone https://github.com/rafaelAzize/devradar-brasil.git
cd devradar-brasil
npm install

cp apps/api/.env.example apps/api/.env   # gere segredos JWT e defina a senha do admin
cp apps/web/.env.example apps/web/.env

npm run dev:db -w @devradar/api          # terminal 1: PostgreSQL embutido (PGlite) na porta 5433
npm run db:deploy -w @devradar/api       # cria as tabelas
npm run db:seed -w @devradar/api         # cria o administrador
npm run sync -w @devradar/api            # importa vagas reais

npm run dev                              # terminal 2: API em :4000 e web em :5173
```

Prefere Docker? `docker compose up --build` e abra http://localhost:8080.
Guia completo, com Neon e solução de problemas: [docs/INSTALACAO.md](docs/INSTALACAO.md).

> 💡 Quer só ver o que cada fonte retornaria, sem banco? `npm run sync:dry -w @devradar/api`

## 🧪 Qualidade

```bash
npm run typecheck   # TypeScript estrito nos dois apps
npm test            # Vitest: classificação, busca, filtros, disponibilidade, HTTP e componentes
npm run build
```

A CI roda typecheck, testes e build e aplica as migrations em um PostgreSQL real a cada pull request.

## 🔐 Segurança

- Validação de entrada com **Zod** em todas as rotas
- Senhas com **bcrypt**; **JWT** de curta duração e refresh token opaco em cookie `httpOnly`, com rotação e detecção de reuso
- **Perfis** de acesso (usuário, moderador, administrador)
- **Rate limiting**, **Helmet**, CORS restrito e limite de payload
- **Prisma** com consultas parametrizadas: SQL cru só via tagged templates
- Conteúdo externo convertido para **texto puro** e links restritos a `http(s)`: sem brecha para XSS

Encontrou uma vulnerabilidade? Siga o [SECURITY.md](SECURITY.md).

## ☁️ Deploy

| Camada | Serviço | Como |
| --- | --- | --- |
| Front-end | Vercel | Root `apps/web`, `VITE_API_URL` apontando para a API |
| Back-end | Render | Blueprint pronto em [`render.yaml`](render.yaml) |
| Banco | Neon | `DATABASE_URL` com `sslmode=require` |
| Sincronização | Render ou GitHub Actions | Agendador interno ou o workflow [`sync.yml`](.github/workflows/sync.yml) |

Passo a passo em [docs/DEPLOY.md](docs/DEPLOY.md).

## 🤝 Contribuindo

Toda ajuda é bem-vinda, de correção de texto a um conector novo. Boas portas de entrada:

- **Sugerir uma empresa ou repositório de vagas** com o template [Nova fonte](https://github.com/rafaelAzize/devradar-brasil/issues/new?template=new_source.yml)
- **Melhorar a classificação** de senioridade e tecnologias em `apps/api/src/sources`
- **Resolver uma issue** marcada como `good first issue`

Leia o [CONTRIBUTING.md](CONTRIBUTING.md), o [Código de Conduta](CODE_OF_CONDUCT.md) e o [ROADMAP.md](ROADMAP.md).

## 📄 Licença

[MIT](LICENSE) © Rafael Azize e contribuidores.

<div align="center">
<br/>
<img src="docs/logo.svg" width="28" alt="" /><br/>
<sub>Idealizado por <strong>Rafael Azize</strong> · Feito com 💙 pela comunidade brasileira de desenvolvedores.</sub>
</div>
