# Fontes de vagas

O DevRadar Brasil só consome **APIs públicas ou fontes autorizadas** para divulgação de vagas. Não fazemos scraping de páginas
nem usamos APIs internas não documentadas. Cada vaga mostra sua origem, a data de publicação e o link oficial de candidatura.

## Conectores disponíveis

| Conector | Variável | O que é | Documentação |
| --- | --- | --- | --- |
| GitHub Issues | `GITHUB_JOB_REPOS` | Repositórios comunitários onde empresas publicam vagas como issues | [REST API · Issues](https://docs.github.com/rest/issues/issues) |
| Greenhouse | `GREENHOUSE_BOARDS` | Job Board API pública das empresas que usam Greenhouse | [Job Board API](https://developers.greenhouse.io/job-board.html) |
| Lever | `LEVER_COMPANIES` | Postings API pública | [Postings API](https://github.com/lever/postings-api) |
| Ashby | `ASHBY_BOARDS` | Public Job Posting API | [Ashby](https://developers.ashbyhq.com/docs/public-job-posting-api) |
| SmartRecruiters | `SMARTRECRUITERS_COMPANIES` | Posting API pública (filtrada para o Brasil) | [Posting API](https://developers.smartrecruiters.com/docs/posting-api) |
| Workable | `WORKABLE_ACCOUNTS` | Widget público de vagas | [Workable](https://help.workable.com/hc/en-us/articles/115012771647) |
| Recruitee | `RECRUITEE_COMPANIES` | Careers Site API | [Recruitee](https://docs.recruitee.com/reference/intro-to-careers-site-api) |
| Remotive | `REMOTIVE_ENABLED` | Vagas remotas; exige atribuição e link para a fonte | [Remotive API](https://github.com/remotive-com/remote-jobs-api) |

## Configuração padrão

**Repositórios comunitários (GitHub):** `frontendbr/vagas`, `backend-br/vagas`, `react-brasil/vagas`, `soujava/vagas-java`,
`CocoaHeadsBrasil/vagas`, `dotnetdevbr/vagas`, `nodejsdevbr/vagas`.

**Empresas (Greenhouse):** QuintoAndar, Stone, C6 Bank, Inter, XP Inc., BTG Pactual, Wildlife Studios, Wellhub (Gympass).

**Empresas (SmartRecruiters):** Bosch, Experian.

Configure um `GITHUB_TOKEN` (sem nenhuma permissão) em produção: sem ele, a API do GitHub limita a 60 requisições por hora.

## Filtros aplicados

- **Senioridade**: só estágio, trainee e júnior. O título prevalece sobre o nível informado pelo sistema de recrutamento.
- **Área**: sistemas de recrutamento de empresas trazem todas as áreas, então o título precisa indicar um cargo de tecnologia.
  Repositórios de vagas dev já são só de tecnologia.
- **Local**: Brasil, ou remoto aberto a LATAM/mundo.
- **Bancos de talentos** não entram: não há uma vaga aberta.
- **Disponibilidade**: issue fechada encerra a vaga; vagas de repositórios com mais de `JOB_MAX_AGE_DAYS` expiram; o link oficial
  é reverificado periodicamente; reports da comunidade tiram a vaga do ar.

## Como sugerir uma nova fonte

Abra uma issue com o template **Nova fonte de vagas**. Para empresas, informe o sistema de recrutamento e o identificador
(por exemplo, `boards.greenhouse.io/<identificador>`). Teste antes com:

```bash
npm run sync:dry -w @devradar/api
```

### Por que Gupy e InHire não estão incluídas?

Elas concentram muitas vagas no Brasil, mas não oferecem uma API pública documentada para terceiros divulgarem vagas.
Se isso mudar, um conector é bem-vindo.
