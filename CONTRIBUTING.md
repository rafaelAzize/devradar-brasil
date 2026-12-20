# Contribuindo com o DevRadar Brasil

Obrigado por querer ajudar! Este projeto existe para facilitar a vida de quem está começando em tecnologia, e toda contribuição conta.

## Formas de contribuir

- 🐞 Reportar bugs e sugerir melhorias pelas [issues](https://github.com/rafaelAzize/devradar-brasil/issues)
- 📡 Propor ou implementar **novos conectores** de fontes de vagas
- ♿ Melhorar acessibilidade, desempenho e textos
- 🧪 Escrever testes
- 📝 Melhorar a documentação

Procure issues com as labels `good first issue` e `help wanted`.

## Fluxo de trabalho

1. Faça um fork e crie uma branch a partir de `main`: `git checkout -b feat/minha-melhoria`
2. Configure o ambiente seguindo o [guia de instalação](docs/INSTALACAO.md)
3. Faça commits pequenos usando [Conventional Commits](https://www.conventionalcommits.org/pt-br/):
   `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
4. Garanta que tudo passa: `npm run typecheck && npm test && npm run build`
5. Abra o PR preenchendo o template

## Padrões de código

- **TypeScript estrito**; evite `any`
- **Validação com Zod** em toda entrada da API
- Regras de negócio em funções puras e testáveis (veja `sources/classify.ts`, `modules/jobs/smart-query.ts`)
- Componentes de UI reutilizáveis em `apps/web/src/components/ui`
- Interface sempre **acessível** (rótulos, foco visível, navegação por teclado), **responsiva** e funcional nos **modos claro e escuro**
- Textos da interface em português do Brasil
- Formatação com Prettier: `npm run format`

## Criando um novo conector de vagas

1. Confirme que a fonte oferece **API pública** ou **autorização explícita**. Não aceitamos scraping de páginas que proíbem coleta automatizada.
2. Crie `apps/api/src/sources/connectors/<fonte>.ts` exportando uma função que retorna um `JobSourceConnector` (veja `types.ts`).
3. Preencha `terms` descrevendo as regras de uso respeitadas (limites, atribuição).
4. Registre o conector em `sources/registry.ts` controlado por variável de ambiente e documente-a no `.env.example`.
5. Adicione testes de parsing com respostas de exemplo.

A normalização, deduplicação, expiração e alertas são aplicadas automaticamente pelo `sync.service.ts`.

## Banco de dados

Alterou o `schema.prisma`? Gere uma migration: `npm run db:migrate -w @devradar/api -- --name descricao-curta` e inclua-a no PR.

## Dúvidas

Abra uma issue ou uma discussão. Seja gentil — todos aqui estão aprendendo. 💙
