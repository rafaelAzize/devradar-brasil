import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { notifyAlertsForJobs } from '../modules/alerts/alerts.matcher.js';
import { checkApplyLink, mapLimit, type LinkCheck } from './availability.js';
import { normalizeRawJob, newSlug } from './normalize.js';
import { buildConnectors } from './registry.js';
import type { JobSourceConnector } from './types.js';

/** Motivos de encerramento. Só STALE pode ser revertido automaticamente. */
export const CLOSED_REASON = {
  STALE: 'STALE',
  SOURCE_CLOSED: 'SOURCE_CLOSED',
  MAX_AGE: 'MAX_AGE',
  LINK_CLOSED: 'LINK_CLOSED',
  EXPIRES_AT: 'EXPIRES_AT',
  COMMUNITY_REPORTS: 'COMMUNITY_REPORTS',
  MODERATOR: 'MODERATOR',
} as const;

export type SyncResult = {
  source: string;
  status: 'SUCCESS' | 'FAILED';
  fetched: number;
  created: number;
  updated: number;
  skipped: number;
  closed: number;
  error?: string;
};

let running = false;
const DAY = 86_400_000;

async function syncConnector(connector: JobSourceConnector): Promise<SyncResult & { newJobIds: string[] }> {
  const source = await prisma.source.upsert({
    where: { key: connector.key },
    create: { key: connector.key, name: connector.name, kind: connector.kind, url: connector.url },
    update: { name: connector.name, url: connector.url },
  });
  const counters = {
    source: connector.key,
    fetched: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    closed: 0,
    newJobIds: [] as string[],
  };
  if (!source.enabled) return { ...counters, status: 'SUCCESS' };

  const run = await prisma.syncRun.create({ data: { sourceId: source.id } });

  try {
    const rawJobs = await connector.fetchJobs(AbortSignal.timeout(120_000));
    counters.fetched = rawJobs.length;
    const now = new Date();
    const maxAgeCutoff = new Date(now.getTime() - env.JOB_MAX_AGE_DAYS * DAY);

    for (const raw of rawJobs) {
      const existing = await prisma.job.findUnique({
        where: { sourceId_externalId: { sourceId: source.id, externalId: raw.externalId } },
        select: { id: true, status: true, closedReason: true },
      });

      // A fonte informou que a vaga foi encerrada (ex.: issue fechada)
      if (raw.closed) {
        if (existing && existing.status === 'APPROVED') {
          await prisma.job.update({
            where: { id: existing.id },
            data: { status: 'EXPIRED', closedReason: CLOSED_REASON.SOURCE_CLOSED, lastSeenAt: now },
          });
          counters.closed++;
        } else counters.skipped++;
        continue;
      }

      const result = normalizeRawJob(raw, connector, now);
      if ('skip' in result) {
        counters.skipped++;
        continue;
      }
      const job = result.job;

      if (existing) {
        // Só reabre vagas expiradas por "não vistas"; demais encerramentos são definitivos
        const reopen = existing.status === 'EXPIRED' && existing.closedReason === CLOSED_REASON.STALE;
        await prisma.job.update({
          where: { id: existing.id },
          data: {
            ...job,
            lastSeenAt: now,
            ...(reopen ? { status: 'APPROVED', closedReason: null } : {}),
          },
        });
        counters.updated++;
        continue;
      }

      // Idade máxima só vale para repositórios comunitários (issues raramente são fechadas);
      // em sistemas de recrutamento a vaga some da lista quando encerra.
      if (connector.kind === 'github-issues' && job.publishedAt < maxAgeCutoff) {
        counters.skipped++;
        continue;
      }

      const duplicateOf = await prisma.job.findFirst({
        where: { fingerprint: job.fingerprint, status: 'APPROVED', NOT: { sourceId: source.id } },
        select: { id: true },
        orderBy: { publishedAt: 'asc' },
      });

      const created = await prisma.job.create({
        data: {
          ...job,
          slug: newSlug(job.title, job.company),
          sourceId: source.id,
          lastSeenAt: now,
          status: duplicateOf ? 'DUPLICATE' : 'APPROVED',
          duplicateOfId: duplicateOf?.id,
        },
        select: { id: true, status: true },
      });
      counters.created++;
      if (created.status === 'APPROVED') counters.newJobIds.push(created.id);
    }

    // Vagas que deixaram de aparecer na fonte por N dias são consideradas encerradas
    await prisma.job.updateMany({
      where: {
        sourceId: source.id,
        status: 'APPROVED',
        lastSeenAt: { lt: new Date(Date.now() - env.JOB_STALE_DAYS * DAY) },
      },
      data: { status: 'EXPIRED', closedReason: CLOSED_REASON.STALE },
    });

    await prisma.$transaction([
      prisma.syncRun.update({
        where: { id: run.id },
        data: { status: 'SUCCESS', finishedAt: new Date(), ...pickCounters(counters) },
      }),
      prisma.source.update({ where: { id: source.id }, data: { lastSyncAt: new Date() } }),
    ]);
    return { ...counters, status: 'SUCCESS' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.warn({ source: connector.key, err: message }, 'Falha ao sincronizar fonte');
    await prisma.syncRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', finishedAt: new Date(), error: message.slice(0, 1000), ...pickCounters(counters) },
    });
    return { ...counters, status: 'FAILED', error: message };
  }
}

function pickCounters(c: { fetched: number; created: number; updated: number; skipped: number }) {
  return { fetched: c.fetched, created: c.created, updated: c.updated, skipped: c.skipped };
}

/** Expira vagas com data limite vencida, antigas demais ou indicações comunitárias antigas. */
export async function expireJobs(now = new Date()) {
  const [byDeadline, byAge, community] = await prisma.$transaction([
    prisma.job.updateMany({
      where: { status: 'APPROVED', expiresAt: { lt: now } },
      data: { status: 'EXPIRED', closedReason: CLOSED_REASON.EXPIRES_AT },
    }),
    prisma.job.updateMany({
      where: {
        status: 'APPROVED',
        source: { kind: 'github-issues' },
        publishedAt: { lt: new Date(now.getTime() - env.JOB_MAX_AGE_DAYS * DAY) },
      },
      data: { status: 'EXPIRED', closedReason: CLOSED_REASON.MAX_AGE },
    }),
    prisma.job.updateMany({
      where: {
        status: 'APPROVED',
        sourceId: null,
        publishedAt: { lt: new Date(now.getTime() - env.COMMUNITY_JOB_TTL_DAYS * DAY) },
      },
      data: { status: 'EXPIRED', closedReason: CLOSED_REASON.MAX_AGE },
    }),
  ]);
  return byDeadline.count + byAge.count + community.count;
}

/**
 * Verifica os links oficiais de candidatura das vagas ativas (as menos verificadas primeiro).
 * Links do próprio GitHub são ignorados: para eles vale o estado da issue.
 */
export async function checkJobLinks(
  options: { limit?: number; check?: (url: string) => Promise<LinkCheck> } = {},
) {
  const limit = options.limit ?? env.LINK_CHECK_BATCH;
  const check = options.check ?? checkApplyLink;
  const cutoff = new Date(Date.now() - env.LINK_CHECK_INTERVAL_HOURS * 3_600_000);
  const jobs = await prisma.job.findMany({
    where: {
      status: 'APPROVED',
      NOT: { applyUrl: { startsWith: 'https://github.com/' } },
      OR: [{ linkCheckedAt: null }, { linkCheckedAt: { lt: cutoff } }],
    },
    select: { id: true, applyUrl: true, title: true },
    orderBy: [{ linkCheckedAt: { sort: 'asc', nulls: 'first' } }],
    take: limit,
  });

  const results = await mapLimit(jobs, 4, async (job) => ({ job, result: await check(job.applyUrl) }));
  let closed = 0;
  for (const { job, result } of results) {
    if (result.status === 'closed') {
      closed++;
      logger.info({ jobId: job.id, title: job.title, reason: result.reason }, 'Vaga encerrada (link indisponível)');
    }
    await prisma.job.update({
      where: { id: job.id },
      data: {
        linkCheckedAt: new Date(),
        ...(result.status === 'closed'
          ? { status: 'EXPIRED', closedReason: CLOSED_REASON.LINK_CLOSED, reviewNote: `Link de candidatura: ${result.reason}` }
          : {}),
      },
    });
  }
  return { checked: jobs.length, closed };
}

/** Executa a sincronização de todas as fontes habilitadas (uma de cada vez, para respeitar limites). */
export async function runSync(connectors = buildConnectors()) {
  if (running) throw new Error('Uma sincronização já está em andamento');
  running = true;
  try {
    const results: SyncResult[] = [];
    const newJobIds: string[] = [];
    for (const connector of connectors) {
      const { newJobIds: ids, ...result } = await syncConnector(connector);
      newJobIds.push(...ids);
      results.push(result);
      logger.info(result, 'Fonte sincronizada');
    }
    const expired = await expireJobs();
    const links = env.LINK_CHECK_ENABLED ? await checkJobLinks() : { checked: 0, closed: 0 };
    if (newJobIds.length) await notifyAlertsForJobs(newJobIds);
    return { results, expired, links };
  } finally {
    running = false;
  }
}

export const isSyncRunning = () => running;

/** Data da última sincronização bem-sucedida (para sincronizar ao iniciar, se estiver atrasada). */
export async function lastSuccessfulSync() {
  const run = await prisma.syncRun.findFirst({ where: { status: 'SUCCESS' }, orderBy: { startedAt: 'desc' } });
  return run?.startedAt ?? null;
}
