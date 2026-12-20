# Deploy em produção

## 1. Banco — Neon

1. Crie um projeto em [neon.tech](https://neon.tech) (região `sa-east-1` se disponível).
2. Copie a connection string **direta** (sem `-pooler`) com `?sslmode=require` para rodar migrations.

## 2. API — Render

1. Em *New → Blueprint*, aponte para o repositório; o [`render.yaml`](../render.yaml) cria o serviço `devradar-api`.
2. Preencha as variáveis marcadas como `sync: false`:
   - `DATABASE_URL` (Neon)
   - `CORS_ORIGINS` e `WEB_URL` (URL da Vercel)
   - `GITHUB_TOKEN` (opcional, recomendado)
3. O start command aplica `prisma migrate deploy` antes de subir.
4. Crie o admin uma vez pelo Shell do Render: `cd apps/api && ADMIN_EMAIL=… ADMIN_PASSWORD=… npx tsx prisma/seed.ts`.

> Planos gratuitos hibernam e pausam o `node-cron`. Nesse caso, defina `SYNC_ENABLED=false` e use o workflow [`sync.yml`](../.github/workflows/sync.yml) (variável de repositório `ENABLE_ACTIONS_SYNC=true` + segredos) ou um Render Cron Job com `npm run sync:prod -w @devradar/api`.

## 3. Web — Vercel

1. Importe o repositório e defina **Root Directory** = `apps/web` (framework Vite detectado).
2. Variáveis:
   - `VITE_API_URL` = URL do Render (ex.: `https://devradar-api.onrender.com`)
   - `VITE_SITE_URL` = URL pública do site
3. O [`vercel.json`](../apps/web/vercel.json) configura o fallback de SPA, cabeçalhos de segurança e cache imutável dos assets.

## 4. Checklist pós-deploy

- [ ] `GET /health` retorna `database: ok`
- [ ] Login persiste após recarregar a página (cookie cross-site exige HTTPS nos dois domínios)
- [ ] `/admin` acessível pelo administrador; “Sincronizar agora” registra execuções
- [ ] Fontes habilitadas tiveram seus termos de uso revisados
