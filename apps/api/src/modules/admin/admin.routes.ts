import { Router } from 'express';
import { z } from 'zod';
import { badRequest, notFound } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { valid, validate } from '../../middleware/validate.js';
import { expireJobs, isSyncRunning, runSync } from '../../sources/sync.service.js';
import { notifyAlertsForJobs } from '../alerts/alerts.matcher.js';
import { idParam } from '../jobs/jobs.schemas.js';
import { jobSelect, toJobDTO } from '../jobs/jobs.service.js';

const statusQuery = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'DUPLICATE', 'REPORTED']).default('PENDING'),
  page: z.coerce.number().int().min(1).default(1),
});
const reviewSchema = z.object({
  action: z.enum(['approve', 'reject', 'expire', 'mark-duplicate']),
  note: z.string().trim().max(500).optional(),
  duplicateOfId: z.string().optional(),
});
const roleSchema = z.object({ role: z.enum(['USER', 'MODERATOR', 'ADMIN']) });
const sourceSchema = z.object({ enabled: z.boolean() });

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('MODERATOR'));

adminRouter.get('/summary', async (_req, res) => {
  const [byStatus, users, lastRuns, reported] = await Promise.all([
    prisma.job.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.user.count(),
    prisma.syncRun.findMany({ orderBy: { startedAt: 'desc' }, take: 10, include: { source: { select: { name: true } } } }),
    prisma.job.count({ where: { reportCount: { gt: 0 } } }),
  ]);
  res.json({
    data: {
      jobs: { ...Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])), REPORTED: reported },
      users,
      syncRunning: isSyncRunning(),
      lastRuns,
    },
  });
});

adminRouter.get('/jobs', validate({ query: statusQuery }), async (req, res) => {
  const { status, page } = valid(req, 'query', statusQuery);
  const pageSize = 25;
  // REPORTED = vagas com reports da comunidade, em qualquer status
  const where = status === 'REPORTED' ? { reportCount: { gt: 0 } } : { status };
  const [total, rows] = await prisma.$transaction([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      select: {
        reportCount: true,
        closedReason: true,
        reports: { select: { reason: true, note: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 10 },
        ...jobSelect,
        description: true,
        reviewNote: true,
        createdAt: true,
        submittedBy: { select: { id: true, name: true, email: true } },
        duplicateOf: { select: { id: true, slug: true, title: true, company: true } },
      },
      orderBy: status === 'REPORTED' ? { reportCount: 'desc' } : { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  res.json({
    data: rows.map(({ submittedBy, duplicateOf, description, reviewNote, createdAt, reportCount, closedReason, reports, ...job }) => ({
      ...toJobDTO(job),
      reportCount,
      closedReason,
      reports,
      description,
      reviewNote,
      createdAt,
      submittedBy,
      duplicateOf,
    })),
    meta: { total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  });
});

adminRouter.post('/jobs/:id/review', validate({ params: idParam, body: reviewSchema }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  const { action, note, duplicateOfId } = valid(req, 'body', reviewSchema);
  const job = await prisma.job.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!job) throw notFound('Vaga não encontrada');
  if (action === 'mark-duplicate' && !duplicateOfId) throw badRequest('Informe duplicateOfId');

  const status = { approve: 'APPROVED', reject: 'REJECTED', expire: 'EXPIRED', 'mark-duplicate': 'DUPLICATE' }[action] as
    'APPROVED' | 'REJECTED' | 'EXPIRED' | 'DUPLICATE';
  const updated = await prisma.job.update({
    where: { id },
    data: {
      status,
      reviewNote: note,
      reviewedById: req.user!.id,
      closedReason: action === 'approve' ? null : action === 'expire' || action === 'reject' ? 'MODERATOR' : undefined,
      // Aprovar após análise zera os reports
      reportCount: action === 'approve' ? 0 : undefined,
      duplicateOfId: action === 'mark-duplicate' ? duplicateOfId : action === 'approve' ? null : undefined,
      publishedAt: action === 'approve' && job.status === 'PENDING' ? new Date() : undefined,
    },
    select: { id: true, status: true },
  });
  if (action === 'approve' && job.status === 'PENDING') await notifyAlertsForJobs([id]);
  logger.info({ jobId: id, action, by: req.user!.id }, 'Vaga moderada');
  res.json({ data: updated });
});

adminRouter.post('/sync', requireRole('ADMIN'), async (_req, res) => {
  if (isSyncRunning()) throw badRequest('Sincronização já em andamento');
  // Executa em segundo plano; o progresso aparece em /admin/summary
  void runSync().catch((err) => logger.error({ err }, 'Falha na sincronização manual'));
  res.status(202).json({ data: { started: true } });
});

adminRouter.post('/expire', requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: { expired: await expireJobs() } });
});

adminRouter.get('/sources', async (_req, res) => {
  const sources = await prisma.source.findMany({
    include: {
      syncRuns: { orderBy: { startedAt: 'desc' }, take: 1 },
      _count: { select: { jobs: { where: { status: 'APPROVED' } } } },
    },
    orderBy: { name: 'asc' },
  });
  res.json({ data: sources });
});

adminRouter.patch('/sources/:id', requireRole('ADMIN'), validate({ params: idParam, body: sourceSchema }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  const source = await prisma.source.update({ where: { id }, data: valid(req, 'body', sourceSchema) });
  res.json({ data: source });
});

adminRouter.get('/users', requireRole('ADMIN'), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json({ data: users });
});

adminRouter.patch('/users/:id/role', requireRole('ADMIN'), validate({ params: idParam, body: roleSchema }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  if (id === req.user!.id) throw badRequest('Você não pode alterar o próprio perfil');
  const user = await prisma.user.update({
    where: { id },
    data: valid(req, 'body', roleSchema),
    select: { id: true, role: true },
  });
  res.json({ data: user });
});
