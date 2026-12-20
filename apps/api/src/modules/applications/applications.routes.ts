import { Router } from 'express';
import { z } from 'zod';
import { notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { valid, validate } from '../../middleware/validate.js';
import { idParam } from '../jobs/jobs.schemas.js';
import { jobSelect, toJobDTO } from '../jobs/jobs.service.js';

const STATUSES = ['SAVED', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const;

const upsertSchema = z.object({
  jobId: z.string().min(1),
  status: z.enum(STATUSES).default('SAVED'),
  notes: z.string().trim().max(2000).optional(),
});
const updateSchema = z.object({
  status: z.enum(STATUSES).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const applicationsRouter = Router();
applicationsRouter.use(requireAuth);

applicationsRouter.get('/', async (req, res) => {
  const apps = await prisma.application.findMany({
    where: { userId: req.user!.id },
    include: { job: { select: jobSelect } },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ data: apps.map(({ job, ...a }) => ({ ...a, job: toJobDTO(job) })) });
});

applicationsRouter.post('/', validate({ body: upsertSchema }), async (req, res) => {
  const body = valid(req, 'body', upsertSchema);
  const job = await prisma.job.findUnique({ where: { id: body.jobId }, select: { id: true } });
  if (!job) throw notFound('Vaga não encontrada');
  const appliedAt = body.status === 'APPLIED' ? new Date() : undefined;
  const app = await prisma.application.upsert({
    where: { userId_jobId: { userId: req.user!.id, jobId: body.jobId } },
    create: { userId: req.user!.id, jobId: body.jobId, status: body.status, notes: body.notes, appliedAt },
    update: { status: body.status, notes: body.notes, appliedAt },
  });
  res.status(201).json({ data: app });
});

applicationsRouter.patch('/:id', validate({ params: idParam, body: updateSchema }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  const body = valid(req, 'body', updateSchema);
  const existing = await prisma.application.findFirst({ where: { id, userId: req.user!.id } });
  if (!existing) throw notFound('Candidatura não encontrada');
  const app = await prisma.application.update({
    where: { id },
    data: {
      ...body,
      appliedAt: body.status === 'APPLIED' && !existing.appliedAt ? new Date() : undefined,
    },
  });
  res.json({ data: app });
});

applicationsRouter.delete('/:id', validate({ params: idParam }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  await prisma.application.deleteMany({ where: { id, userId: req.user!.id } });
  res.status(204).end();
});
