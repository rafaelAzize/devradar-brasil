import type { Alert, Job } from '@prisma/client';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { normalizeText } from '../../lib/text.js';

type MatchableJob = Pick<
  Job,
  'title' | 'company' | 'description' | 'technologies' | 'seniority' | 'workMode' | 'noExperience' | 'city' | 'state' | 'location'
>;
type MatchableAlert = Pick<Alert, 'query' | 'technologies' | 'seniorities' | 'workModes' | 'location' | 'noExperienceOnly'>;

/** Regra pura e testável: a vaga atende a todos os critérios definidos no alerta? */
export function jobMatchesAlert(job: MatchableJob, alert: MatchableAlert): boolean {
  if (alert.noExperienceOnly && !job.noExperience) return false;
  if (alert.seniorities.length && !alert.seniorities.includes(job.seniority)) return false;
  if (alert.workModes.length && !alert.workModes.includes(job.workMode)) return false;
  if (alert.technologies.length && !alert.technologies.some((t) => job.technologies.includes(t))) return false;
  if (alert.location) {
    const wanted = normalizeText(alert.location);
    const where = normalizeText([job.city, job.state, job.location].filter(Boolean).join(' '));
    if (!where.includes(wanted) && !(job.workMode === 'REMOTE' && /remot/.test(wanted))) return false;
  }
  if (alert.query) {
    const haystack = normalizeText(`${job.title} ${job.company} ${job.description}`);
    const terms = normalizeText(alert.query).split(' ').filter((t) => t.length > 1);
    if (!terms.every((t) => haystack.includes(t))) return false;
  }
  return true;
}

/** Gera notificações para os usuários cujos alertas casam com vagas recém-publicadas. */
export async function notifyAlertsForJobs(jobIds: string[]) {
  const [jobs, alerts] = await Promise.all([
    prisma.job.findMany({ where: { id: { in: jobIds }, status: 'APPROVED' } }),
    prisma.alert.findMany({ where: { active: true } }),
  ]);
  const data: Array<{ userId: string; alertId: string; jobId: string }> = [];
  for (const alert of alerts) {
    for (const job of jobs) if (jobMatchesAlert(job, alert)) data.push({ userId: alert.userId, alertId: alert.id, jobId: job.id });
  }
  if (!data.length) return 0;
  const result = await prisma.notification.createMany({ data, skipDuplicates: true });
  await prisma.alert.updateMany({ where: { id: { in: alerts.map((a) => a.id) } }, data: { lastCheckedAt: new Date() } });
  logger.info({ notifications: result.count }, 'Alertas processados');
  return result.count;
}
