import type { Prisma } from '@prisma/client';
import { env } from '../../config/env.js';
import { conflict, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { jobFingerprint } from '../../sources/dedupe.js';
import { parseLocation } from '../../sources/classify.js';
import { newSlug } from '../../sources/normalize.js';
import { toPlainText } from '../../lib/text.js';
import type { ListJobsQuery } from './jobs.schemas.js';
import { parseSmartQuery } from './smart-query.js';

export const jobSelect = {
  id: true,
  slug: true,
  title: true,
  company: true,
  location: true,
  city: true,
  state: true,
  workMode: true,
  seniority: true,
  noExperience: true,
  technologies: true,
  salaryMin: true,
  salaryMax: true,
  applyUrl: true,
  sourceUrl: true,
  publishedAt: true,
  expiresAt: true,
  status: true,
  source: { select: { key: true, name: true, url: true, kind: true } },
} satisfies Prisma.JobSelect;

type JobRow = Prisma.JobGetPayload<{ select: typeof jobSelect }>;

/** Toda vaga expõe origem, data de publicação e link oficial de candidatura. */
export function toJobDTO(job: JobRow, favoriteIds?: Set<string>) {
  return {
    ...job,
    origin: job.source
      ? { type: 'source' as const, name: job.source.name, url: job.source.url, kind: job.source.kind }
      : { type: 'community' as const, name: 'Comunidade DevRadar', url: null, kind: 'community' },
    source: undefined,
    isFavorite: favoriteIds ? favoriteIds.has(job.id) : undefined,
  };
}

export function buildJobWhere(query: Partial<ListJobsQuery>): Prisma.JobWhereInput {
  const and: Prisma.JobWhereInput[] = [{ status: 'APPROVED' }];

  if (query.q) {
    const smart = parseSmartQuery(query.q);
    if (smart.technologies.length) and.push({ technologies: { hasEvery: smart.technologies } });
    if (smart.seniorities.length) and.push({ seniority: { in: smart.seniorities } });
    if (smart.workModes.length) and.push({ workMode: { in: smart.workModes } });
    if (smart.state) and.push({ state: smart.state });
    if (smart.noExperience) and.push({ noExperience: true });
    for (const term of smart.terms) {
      and.push({
        OR: [
          { title: { contains: term, mode: 'insensitive' } },
          { company: { contains: term, mode: 'insensitive' } },
          { description: { contains: term, mode: 'insensitive' } },
        ],
      });
    }
  }
  if (query.technologies?.length) and.push({ technologies: { hasSome: query.technologies } });
  if (query.seniority?.length) and.push({ seniority: { in: query.seniority } });
  if (query.workMode?.length) and.push({ workMode: { in: query.workMode } });
  if (query.state) and.push({ state: query.state });
  if (query.location) {
    and.push({
      OR: [
        { city: { contains: query.location, mode: 'insensitive' } },
        { location: { contains: query.location, mode: 'insensitive' } },
      ],
    });
  }
  if (query.noExperience) and.push({ noExperience: true });
  return { AND: and };
}

async function favoriteSet(userId: string | undefined, jobIds: string[]) {
  if (!userId || !jobIds.length) return undefined;
  const favs = await prisma.favorite.findMany({ where: { userId, jobId: { in: jobIds } }, select: { jobId: true } });
  return new Set(favs.map((f) => f.jobId));
}

export async function listJobs(query: ListJobsQuery, userId?: string) {
  const where = buildJobWhere(query);
  const [total, rows] = await prisma.$transaction([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      select: jobSelect,
      orderBy: { publishedAt: query.sort === 'oldest' ? 'asc' : 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);
  const favs = await favoriteSet(userId, rows.map((r) => r.id));
  return {
    data: rows.map((r) => toJobDTO(r, favs)),
    meta: {
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      interpreted: query.q ? parseSmartQuery(query.q) : undefined,
    },
  };
}

export async function getJob(idOrSlug: string, userId?: string) {
  const job = await prisma.job.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], status: { in: ['APPROVED', 'EXPIRED'] } },
    select: { ...jobSelect, description: true },
  });
  if (!job) throw notFound('Vaga não encontrada');
  const favs = await favoriteSet(userId, [job.id]);
  const related = await prisma.job.findMany({
    where: { status: 'APPROVED', id: { not: job.id }, technologies: { hasSome: job.technologies.slice(0, 3) } },
    select: jobSelect,
    orderBy: { publishedAt: 'desc' },
    take: 4,
  });
  return {
    ...toJobDTO(job, favs),
    description: job.description,
    related: related.map((r) => toJobDTO(r)),
  };
}

export type SubmitJobInput = {
  title: string;
  company: string;
  description: string;
  location?: string;
  workMode: 'REMOTE' | 'HYBRID' | 'ONSITE' | 'UNKNOWN';
  seniority: 'INTERNSHIP' | 'TRAINEE' | 'JUNIOR';
  noExperience: boolean;
  technologies: string[];
  applyUrl: string;
  salaryMin?: number;
  salaryMax?: number;
  expiresAt?: Date;
};

/** Envio comunitário: entra como PENDING e passa por moderação. */
export async function submitJob(input: SubmitJobInput, userId: string) {
  const loc = parseLocation(input.location);
  const fingerprint = jobFingerprint({ company: input.company, title: input.title, city: loc.city });
  const possibleDuplicate = await prisma.job.findFirst({
    where: { fingerprint, status: { in: ['APPROVED', 'PENDING'] } },
    select: { id: true },
  });
  const job = await prisma.job.create({
    data: {
      slug: newSlug(input.title, input.company),
      title: toPlainText(input.title, 140),
      company: toPlainText(input.company, 100),
      description: toPlainText(input.description, 10000),
      location: input.location ? toPlainText(input.location, 120) : null,
      city: loc.city,
      state: loc.state,
      workMode: input.workMode,
      seniority: input.seniority,
      noExperience: input.noExperience || input.seniority === 'INTERNSHIP',
      technologies: input.technologies,
      applyUrl: input.applyUrl,
      salaryMin: input.salaryMin,
      salaryMax: input.salaryMax,
      expiresAt: input.expiresAt,
      publishedAt: new Date(),
      status: 'PENDING',
      fingerprint,
      duplicateOfId: possibleDuplicate?.id,
      submittedById: userId,
    },
    select: { id: true, slug: true, status: true },
  });
  return { ...job, possibleDuplicate: Boolean(possibleDuplicate) };
}

export async function listMySubmissions(userId: string) {
  return prisma.job.findMany({
    where: { submittedById: userId },
    select: { id: true, slug: true, title: true, company: true, status: true, reviewNote: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
}

export type ReportReason = 'CLOSED' | 'BROKEN_LINK' | 'SCAM' | 'NOT_JUNIOR' | 'OTHER';

/**
 * Registra um report. Ao atingir REPORTS_TO_HIDE reports, a vaga sai do ar
 * (EXPIRED/COMMUNITY_REPORTS) e aparece na fila "Reportadas" da moderação.
 * Suspeita de golpe tira a vaga do ar imediatamente para revisão.
 */
export async function reportJob(jobId: string, userId: string, input: { reason: ReportReason; note?: string }) {
  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { id: true, status: true } });
  if (!job) throw notFound('Vaga não encontrada');
  const already = await prisma.jobReport.findUnique({ where: { jobId_userId: { jobId, userId } } });
  if (already) throw conflict('Você já reportou esta vaga. Obrigado!');

  const [, updated] = await prisma.$transaction([
    prisma.jobReport.create({ data: { jobId, userId, reason: input.reason, note: input.note } }),
    prisma.job.update({ where: { id: jobId }, data: { reportCount: { increment: 1 } }, select: { reportCount: true } }),
  ]);

  const hide = job.status === 'APPROVED' && (input.reason === 'SCAM' || updated.reportCount >= env.REPORTS_TO_HIDE);
  if (hide) {
    await prisma.job.update({
      where: { id: jobId },
      data:
        input.reason === 'SCAM'
          ? { status: 'PENDING', reviewNote: 'Reportada como possível golpe' }
          : { status: 'EXPIRED', closedReason: 'COMMUNITY_REPORTS' },
    });
  }
  return { reportCount: updated.reportCount, hidden: hide };
}
