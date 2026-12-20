import { z } from 'zod';
import { TECHNOLOGY_BY_SLUG } from '../../sources/technologies.js';

export const SENIORITIES = ['INTERNSHIP', 'TRAINEE', 'JUNIOR', 'MID', 'SENIOR', 'UNKNOWN'] as const;
export const WORK_MODES = ['REMOTE', 'HYBRID', 'ONSITE', 'UNKNOWN'] as const;

/** Aceita "a,b" ou ?x=a&x=b e devolve string[]. */
const list = <T extends z.ZodTypeAny>(item: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : (Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean)))
    .pipe(z.array(item).max(20));

export const listJobsQuery = z.object({
  q: z.string().trim().max(120).optional(),
  technologies: list(z.string().refine((s) => TECHNOLOGY_BY_SLUG.has(s), 'Tecnologia desconhecida')),
  seniority: list(z.enum(SENIORITIES)),
  workMode: list(z.enum(WORK_MODES)),
  state: z.string().trim().toUpperCase().length(2).optional(),
  location: z.string().trim().max(80).optional(),
  noExperience: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  sort: z.enum(['recent', 'oldest']).default('recent'),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListJobsQuery = z.infer<typeof listJobsQuery>;

export const idParam = z.object({ id: z.string().min(1).max(100) });

const httpsUrl = z
  .string()
  .trim()
  .url('URL inválida')
  .max(500)
  .refine((u) => /^https?:\/\//i.test(u), 'Use um link http(s)');

export const submitJobSchema = z.object({
  title: z.string().trim().min(4).max(140),
  company: z.string().trim().min(2).max(100),
  description: z.string().trim().min(40, 'Descreva a vaga com ao menos 40 caracteres').max(10000),
  location: z.string().trim().max(120).optional(),
  workMode: z.enum(WORK_MODES).default('UNKNOWN'),
  seniority: z.enum(['INTERNSHIP', 'TRAINEE', 'JUNIOR']),
  noExperience: z.boolean().default(false),
  technologies: z.array(z.string().refine((s) => TECHNOLOGY_BY_SLUG.has(s))).max(12).default([]),
  applyUrl: httpsUrl,
  salaryMin: z.number().int().min(0).max(100000).optional(),
  salaryMax: z.number().int().min(0).max(100000).optional(),
  expiresAt: z.coerce.date().optional(),
});

export const reportJobSchema = z.object({
  reason: z.enum(['CLOSED', 'BROKEN_LINK', 'SCAM', 'NOT_JUNIOR', 'OTHER']),
  note: z.string().trim().max(500).optional(),
});
