import cron from 'node-cron';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { lastSuccessfulSync, runSync } from './sources/sync.service.js';

const SIX_HOURS = 6 * 3_600_000;

function safeRun(origin: string) {
  runSync()
    .then(({ results, expired, links }) =>
      logger.info({ origin, sources: results.length, expired, links }, 'Sincronização automática concluída'),
    )
    .catch((err) => logger.error({ err, origin }, 'Falha na sincronização automática'));
}

/**
 * Agenda a sincronização periódica dentro do processo da API.
 * Ao iniciar, se a última sincronização for antiga (ex.: servidor hibernou), roda uma imediatamente.
 */
export function startScheduler() {
  if (!env.SYNC_ENABLED) {
    logger.info('Sincronização automática desabilitada (SYNC_ENABLED=false)');
    return;
  }
  if (!cron.validate(env.SYNC_CRON)) throw new Error(`SYNC_CRON inválido: ${env.SYNC_CRON}`);
  cron.schedule(env.SYNC_CRON, () => safeRun('cron'));
  logger.info({ cron: env.SYNC_CRON }, 'Sincronização automática agendada');

  if (env.SYNC_ON_BOOT) {
    setTimeout(async () => {
      try {
        const last = await lastSuccessfulSync();
        if (!last || Date.now() - last.getTime() > SIX_HOURS) safeRun('boot');
      } catch (err) {
        logger.warn({ err }, 'Não foi possível verificar a última sincronização');
      }
    }, 5_000).unref();
  }
}
