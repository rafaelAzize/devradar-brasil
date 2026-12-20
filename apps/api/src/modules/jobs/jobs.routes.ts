import { Router } from 'express';
import { badRequest } from '../../lib/errors.js';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { submitLimiter } from '../../middleware/rate-limit.js';
import { valid, validate } from '../../middleware/validate.js';
import { idParam, listJobsQuery, reportJobSchema, submitJobSchema } from './jobs.schemas.js';
import * as jobs from './jobs.service.js';

export const jobsRouter = Router();

jobsRouter.get('/', optionalAuth, validate({ query: listJobsQuery }), async (req, res) => {
  res.set('Cache-Control', req.user ? 'private, no-store' : 'public, max-age=60');
  res.json(await jobs.listJobs(valid(req, 'query', listJobsQuery), req.user?.id));
});

jobsRouter.get('/mine/submissions', requireAuth, async (req, res) => {
  res.json({ data: await jobs.listMySubmissions(req.user!.id) });
});

jobsRouter.get('/:id', optionalAuth, validate({ params: idParam }), async (req, res) => {
  res.json({ data: await jobs.getJob(valid(req, 'params', idParam).id, req.user?.id) });
});

jobsRouter.post('/', requireAuth, submitLimiter, validate({ body: submitJobSchema }), async (req, res) => {
  const body = valid(req, 'body', submitJobSchema);
  if (body.salaryMin && body.salaryMax && body.salaryMin > body.salaryMax) {
    throw badRequest('Salário mínimo maior que o máximo');
  }
  res.status(201).json({ data: await jobs.submitJob(body, req.user!.id) });
});

/** Report da comunidade: vaga encerrada, link quebrado, suspeita de golpe… */
jobsRouter.post('/:id/report', requireAuth, submitLimiter, validate({ params: idParam, body: reportJobSchema }), async (req, res) => {
  const { id } = valid(req, 'params', idParam);
  res.status(201).json({ data: await jobs.reportJob(id, req.user!.id, valid(req, 'body', reportJobSchema)) });
});
