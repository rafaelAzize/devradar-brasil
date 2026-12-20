import { fetchJson } from '../http.js';
import type { JobSourceConnector } from '../types.js';

type GreenhouseResponse = {
  jobs: Array<{
    id: number;
    title: string;
    absolute_url: string;
    updated_at: string;
    first_published?: string;
    location: { name: string } | null;
    content?: string;
    company_name?: string;
  }>;
};

/**
 * Greenhouse Job Board API — endpoint público oferecido pelas empresas para divulgar vagas.
 * https://developers.greenhouse.io/job-board.html
 */
export function greenhouseConnector(board: string): JobSourceConnector {
  return {
    key: `greenhouse:${board}`,
    name: `Greenhouse · ${board}`,
    kind: 'greenhouse',
    url: `https://boards.greenhouse.io/${board}`,
    terms: 'Job Board API pública do Greenhouse (somente leitura).',
    async fetchJobs(signal) {
      const data = await fetchJson<GreenhouseResponse>(
        `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`,
        { signal },
      );
      return data.jobs.map((job) => ({
        externalId: String(job.id),
        title: job.title,
        company: job.company_name ?? board,
        description: job.content ?? '',
        location: job.location?.name ?? null,
        applyUrl: job.absolute_url,
        sourceUrl: job.absolute_url,
        publishedAt: new Date(job.first_published ?? job.updated_at),
      }));
    },
  };
}
