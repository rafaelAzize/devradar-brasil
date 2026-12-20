import type { Seniority, WorkMode } from '@prisma/client';

/** Vaga como recebida de uma fonte externa, antes da normalização. */
export type RawJob = {
  externalId: string;
  title: string;
  company: string;
  description: string;
  location?: string | null;
  applyUrl: string;
  sourceUrl?: string | null;
  publishedAt: Date;
  expiresAt?: Date | null;
  labels?: string[];
  /** A fonte indica que a vaga foi encerrada (ex.: issue fechada) */
  closed?: boolean;
  /** Dicas opcionais quando a fonte já informa os dados estruturados */
  seniority?: Seniority;
  workMode?: WorkMode;
};

export interface JobSourceConnector {
  /** Identificador estável, ex.: "github:frontendbr/vagas" */
  key: string;
  name: string;
  kind: 'github-issues' | 'greenhouse' | 'lever' | 'remotive' | 'ashby' | 'smartrecruiters' | 'workable' | 'recruitee';
  /** Página pública da fonte, exibida como atribuição */
  url: string;
  /** Observação sobre os termos de uso respeitados */
  terms: string;
  fetchJobs(signal?: AbortSignal): Promise<RawJob[]>;
}
