import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { BR_STATES } from '../../sources/classify.js';
import { TECHNOLOGIES } from '../../sources/technologies.js';

export const metaRouter = Router();

metaRouter.get('/technologies', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=86400');
  res.json({ data: TECHNOLOGIES.map(({ slug, label, category }) => ({ slug, label, category })) });
});

metaRouter.get('/states', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=86400');
  res.json({ data: Object.keys(BR_STATES).sort() });
});

/** Fontes públicas: transparência sobre a origem das vagas. */
metaRouter.get('/sources', async (_req, res) => {
  const sources = await prisma.source.findMany({
    where: { enabled: true },
    select: { key: true, name: true, url: true, kind: true, lastSyncAt: true, _count: { select: { jobs: { where: { status: 'APPROVED' } } } } },
    orderBy: { name: 'asc' },
  });
  res.json({ data: sources.map(({ _count, ...s }) => ({ ...s, activeJobs: _count.jobs })) });
});
