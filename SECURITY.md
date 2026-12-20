# Política de Segurança

## Versões suportadas

Apenas a versão mais recente da branch `main` recebe correções de segurança.

## Reportando uma vulnerabilidade

**Não abra issues públicas para vulnerabilidades.**

Use o recurso [Private vulnerability reporting](https://github.com/rafaelAzize/devradar-brasil/security/advisories/new) do GitHub e inclua:

- Descrição da vulnerabilidade e impacto potencial
- Passos para reproduzir (prova de conceito, se possível)
- Versão/commit afetado

Compromissos dos mantenedores:

- Confirmar o recebimento em até **3 dias úteis**
- Enviar uma avaliação inicial em até **7 dias**
- Manter você informado até a correção e creditar sua descoberta (se desejar)

## Boas práticas adotadas

- Segredos apenas em variáveis de ambiente (nunca versionados)
- Senhas com bcrypt (custo 12); tokens de acesso de curta duração
- Refresh tokens opacos armazenados como hash HMAC, com rotação e revogação em caso de reuso
- Rate limiting em autenticação e envio de conteúdo
- Validação de toda entrada com Zod e consultas parametrizadas via Prisma
- Conteúdo de terceiros convertido para texto puro (sem HTML) antes de persistir
- Dependências monitoradas pelo Dependabot

## Escopo

Testes de segurança devem ser feitos **apenas em ambiente local**. Não realize testes de carga, varreduras automatizadas ou engenharia social contra a instância pública.
