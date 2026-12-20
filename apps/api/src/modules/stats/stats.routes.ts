import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { TECHNOLOGY_BY_SLUG } from '../../sources/technologies.js';

export const statsRouter = Router();

let cache: { at: number; value: unknown } | null = null;
const TTL = 5 * 60_000;

statsRouter.get('/overview', async (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  if (cache && Date.now() - cache.at < TTL) {
    res.json({ data: cache.value });
    return;
  }
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const active = { status: 'APPROVED' as const };

  const [total, lastWeek, noExperience, bySeniority, byWorkMode, byState, techRows, timeline, sources, companies] =
    await Promise.all([
      prisma.job.count({ where: active }),
      prisma.job.count({ where: { ...active, publishedAt: { gte: weekAgo } } }),
      prisma.job.count({ where: { ...active, noExperience: true } }),
      prisma.job.groupBy({ by: ['seniority'], where: active, _count: { _all: true } }),
      prisma.job.groupBy({ by: ['workMode'], where: active, _count: { _all: true } }),
      prisma.job.groupBy({
        by: ['state'],
        where: { ...active, state: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { state: 'desc' } },
        take: 10,
      }),
      // Consulta parametrizada (tagged template): imune a SQL injection
      prisma.$queryRaw<Array<{ tech: string; count: bigint }>>`
        SELECT unnest("technologies") AS tech, COUNT(*) AS count
        FROM "Job" WHERE "status" = 'APPROVED'
        GROUP BY tech ORDER BY count DESC LIMIT 15`,
      prisma.$queryRaw<Array<{ day: Date; count: bigint }>>`
        SELECT date_trunc('day', "publishedAt") AS day, COUNT(*) AS count
        FROM "Job" WHERE "status" IN ('APPROVED','EXPIRED') AND "publishedAt" >= now() - interval '30 days'
        GROUP BY day ORDER BY day ASC`,
      prisma.source.count({ where: { enabled: true } }),
      prisma.job.groupBy({
        by: ['company'],
        where: active,
        _count: { _all: true },
        orderBy: { _count: { company: 'desc' } },
        take: 12,
      }),
    ]);

  const value = {
    total,
    lastWeek,
    noExperience,
    sources,
    bySeniority: Object.fromEntries(bySeniority.map((r) => [r.seniority, r._count._all])),
    byWorkMode: Object.fromEntries(byWorkMode.map((r) => [r.workMode, r._count._all])),
    byState: byState.map((r) => ({ state: r.state, count: r._count._all })),
    technologies: techRows.map((r) => ({
      slug: r.tech,
      label: TECHNOLOGY_BY_SLUG.get(r.tech)?.label ?? r.tech,
      count: Number(r.count),
    })),
    companies: companies.map((r) => ({ name: r.company, count: r._count._all })),
    timeline: timeline.map((r) => ({ day: r.day.toISOString().slice(0, 10), count: Number(r.count) })),
  };
  cache = { at: Date.now(), value };
  res.json({ data: value });
});
