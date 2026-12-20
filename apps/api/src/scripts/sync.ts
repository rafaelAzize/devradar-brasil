/**
 * Sincronização avulsa — usada pelo Render Cron Job ou GitHub Actions agendado.
 *   npm run sync            (desenvolvimento)
 *   npm run sync:prod       (após build)
 */
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { runSync } from '../sources/sync.service.js';

try {
  const { results, expired } = await runSync();
  const failed = results.filter((r) => r.status === 'FAILED');
  logger.info({ sources: results.length, failed: failed.length, expired }, 'Sincronização concluída');
  await prisma.$disconnect();
  process.exit(failed.length === results.length && results.length > 0 ? 1 : 0);
} catch (err) {
  logger.error({ err }, 'Sincronização falhou');
  await prisma.$disconnect();
  process.exit(1);
}
