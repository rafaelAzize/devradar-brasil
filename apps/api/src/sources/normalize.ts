import crypto from 'node:crypto';
import type { Seniority, WorkMode } from '@prisma/client';
import { isSafeHttpUrl, normalizeText, slugify, tidyJobTitle, tidyLocation, toPlainText } from '../lib/text.js';
import {
  TARGET_SENIORITIES,
  detectNoExperience,
  detectSeniority,
  detectTechnologies,
  detectWorkMode,
  isTechRole,
  parseLocation,
} from './classify.js';
import { jobFingerprint } from './dedupe.js';
import type { JobSourceConnector, RawJob } from './types.js';

export type NormalizedJob = {
  externalId: string;
  title: string;
  company: string;
  description: string;
  location: string | null;
  city: string | null;
  state: string | null;
  workMode: WorkMode;
  seniority: Seniority;
  noExperience: boolean;
  technologies: string[];
  applyUrl: string;
  sourceUrl: string | null;
  publishedAt: Date;
  expiresAt: Date | null;
  fingerprint: string;
};

/** Países/cidades estrangeiros comuns em repositórios de vagas (vaga presencial fora do Brasil). */
const FOREIGN_LOCATION =
  /(mexico|argentina|chile|colombia|peru|uruguai|uruguay|portugal|lisboa|espanha|spain|usa|united states|estados unidos|canada|germany|alemanha|london|reino unido|united kingdom|india)/;

export type SkipReason = 'invalid' | 'seniority' | 'location' | 'expired' | 'role';

/** Bancos de talentos não são vagas: não há posição aberta para candidatura. */
const TALENT_POOL = /(banco de talentos|talent pool|talent community|cadastro reserva)/;

export function newSlug(title: string, company: string): string {
  return `${slugify(`${title} ${company}`)}-${crypto.randomBytes(3).toString('hex')}`;
}

/**
 * Normaliza uma vaga bruta. Retorna o motivo do descarte quando a vaga não atende
 * ao foco do DevRadar (estágio, trainee e júnior no Brasil ou remoto aberto ao Brasil).
 */
export function normalizeRawJob(
  raw: RawJob,
  connector: Pick<JobSourceConnector, 'kind'>,
  now = new Date(),
): { job: NormalizedJob } | { skip: SkipReason } {
  const title = tidyJobTitle(toPlainText(raw.title, 200).replace(/\s+/g, ' '));
  const company = toPlainText(raw.company, 120).replace(/\s+/g, ' ');
  if (!title || !company || !isSafeHttpUrl(raw.applyUrl)) return { skip: 'invalid' };
  if (raw.expiresAt && raw.expiresAt < now) return { skip: 'expired' };

  // Fontes de vagas dev (GitHub) já são só de tecnologia; ATS de empresas trazem todas as áreas
  if (connector.kind !== 'github-issues' && !isTechRole(title)) return { skip: 'role' };
  if (TALENT_POOL.test(normalizeText(title))) return { skip: 'invalid' };

  const description = toPlainText(raw.description);
  const labels = raw.labels ?? [];
  // O título manda: o nível declarado pelo ATS às vezes diverge (ex.: "Mid-level" marcado como entry level)
  const fromTitle = detectSeniority(title);
  const seniority = fromTitle !== 'UNKNOWN' ? fromTitle : (raw.seniority ?? detectSeniority(title, labels));
  const noExperience = detectNoExperience(seniority, title, description, labels.join(' '));

  if (!TARGET_SENIORITIES.includes(seniority) && !(seniority === 'UNKNOWN' && noExperience)) {
    return { skip: 'seniority' };
  }

  const workMode = raw.workMode ?? detectWorkMode(raw.location, labels.join(' '), title, description.slice(0, 1500));
  const loc = parseLocation(raw.location);
  const locationText = normalizeText(raw.location ?? '');
  const foreignOnly = !loc.isBrazil && FOREIGN_LOCATION.test(locationText) && workMode !== 'REMOTE';
  const openToBrazil =
    (connector.kind === 'github-issues' && !foreignOnly) ||
    loc.isBrazil ||
    (workMode === 'REMOTE' && /(latam|latin america|americas|worldwide|anywhere|global)/.test(locationText));
  if (!openToBrazil) return { skip: 'location' };

  return {
    job: {
      externalId: raw.externalId,
      title,
      company,
      description,
      location: raw.location ? tidyLocation(toPlainText(raw.location, 160)) || null : null,
      city: loc.city,
      state: loc.state,
      workMode,
      seniority,
      noExperience,
      technologies: detectTechnologies(title, labels.join(' '), description),
      applyUrl: raw.applyUrl,
      sourceUrl: raw.sourceUrl ?? null,
      publishedAt: raw.publishedAt,
      expiresAt: raw.expiresAt ?? null,
      fingerprint: jobFingerprint({ company, title, city: loc.city }),
    },
  };
}
