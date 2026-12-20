import { Router } from 'express';
import { z } from 'zod';
import { badRequest, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { valid, validate } from '../../middleware/validate.js';
import { TECHNOLOGY_BY_SLUG } from '../../sources/technologies.js';
import { SENIORITIES, WORK_MODES, idParam } from '../jobs/jobs.schemas.js';

const alertSchema = z.object({
  name: z.string().trim().min(2).max(60),
  query: z.string().trim().max(120).optional().nullable(),
  technologies: z.array(z.string().refine((s) => TECHNOLOGY_BY_SLUG.has(s), 'Tecnologia desconhecida')).max(10).default([]),
  seniorities: z.array(z.enum(SENIORITIES)).max(6).default([]),
  workModes: z.array(z.enum(WORK_MODES)).max(4).default([]),
  location: z.string().trim().max(80).optional().nullable(),
  noExperienceOnly: z.boolean().default(false),
  active: z.boolean().default(true),
});

const MAX_ALERTS = 10;

export const alertsRouter = Router();
alertsRouter.use(requireAuth);

alertsRouter.get('/', async (req, res) => {
  const alerts = await prisma.alert.findMany({
    where: { userId: req.user!.id },
    include: { _count: { select: { notifications: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ data: alerts });
});

alertsRouter.post('/', validate({ body: alertSchema }), async (req, res) => {
  const count = await prisma.alert.count({ where: { userId: req.user!.id } });
  if (count >= MAX_ALERTS) throw badRequest(`Limite de ${MAX_ALERTS} alertas atingido`);
  const alert = await prisma.alert.create({ data: { ...valid(req, 'body', alertSchema), userId: req.user!.id } });
  res.status(201).json({ data: alert });
});

alertsRouter.patch('/:id', validate({ params: idParam, body: alertSchema.partial() }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  const existing = await prisma.alert.findFirst({ where: { id, userId: req.user!.id } });
  if (!existing) throw notFound('Alerta não encontrado');
  const alert = await prisma.alert.update({ where: { id }, data: valid(req, 'body', alertSchema.partial()) });
  res.json({ data: alert });
});

alertsRouter.delete('/:id', validate({ params: idParam }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  await prisma.alert.deleteMany({ where: { id, userId: req.user!.id } });
  res.status(204).end();
});
