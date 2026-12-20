import { Router } from 'express';
import { notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { valid, validate } from '../../middleware/validate.js';
import { idParam } from '../jobs/jobs.schemas.js';
import { jobSelect, toJobDTO } from '../jobs/jobs.service.js';

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

favoritesRouter.get('/', async (req, res) => {
  const favs = await prisma.favorite.findMany({
    where: { userId: req.user!.id },
    include: { job: { select: jobSelect } },
    orderBy: { createdAt: 'desc' },
  });
  const ids = new Set(favs.map((f) => f.jobId));
  res.json({ data: favs.map((f) => ({ savedAt: f.createdAt, job: toJobDTO(f.job, ids) })) });
});

favoritesRouter.put('/:id', validate({ params: idParam }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  const job = await prisma.job.findUnique({ where: { id }, select: { id: true } });
  if (!job) throw notFound('Vaga não encontrada');
  await prisma.favorite.upsert({
    where: { userId_jobId: { userId: req.user!.id, jobId: id } },
    create: { userId: req.user!.id, jobId: id },
    update: {},
  });
  res.status(204).end();
});

favoritesRouter.delete('/:id', validate({ params: idParam }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  await prisma.favorite.deleteMany({ where: { userId: req.user!.id, jobId: id } });
  res.status(204).end();
});
