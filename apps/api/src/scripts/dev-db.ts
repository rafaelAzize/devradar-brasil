/**
 * Banco PostgreSQL de DESENVOLVIMENTO sem instalação (PGlite: Postgres compilado para WebAssembly).
 * Útil quando não há PostgreSQL nem Docker na máquina. Os dados ficam em apps/api/.pglite.
 *
 *   npm run dev:db -w @devradar/api
 *   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?connection_limit=1&sslmode=disable&pgbouncer=true
 *
 * Não use em produção.
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const port = Number(process.env.DEV_DB_PORT ?? 5433);
const db = await PGlite.create('./.pglite');
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 20 });
await server.start();
console.log(`PGlite (PostgreSQL de desenvolvimento) ouvindo em 127.0.0.1:${port}`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());
