import { fetchJson } from '../http.js';
import type { JobSourceConnector } from '../types.js';

type RemotiveResponse = {
  jobs: Array<{
    id: number;
    url: string;
    title: string;
    company_name: string;
    category: string;
    tags: string[];
    publication_date: string;
    candidate_required_location: string;
    description: string;
  }>;
};

/**
 * Remotive Public API — exige atribuição à Remotive e link para a vaga original,
 * e recomenda no máximo poucas requisições por dia. https://remotive.com/api-documentation
 */
export function remotiveConnector(): JobSourceConnector {
  return {
    key: 'remotive',
    name: 'Remotive',
    kind: 'remotive',
    url: 'https://remotive.com',
    terms: 'API pública da Remotive; exige atribuição e link para a vaga original. Sincronizar no máximo 4x/dia.',
    async fetchJobs(signal) {
      const data = await fetchJson<RemotiveResponse>(
        'https://remotive.com/api/remote-jobs?category=software-dev&limit=200',
        { signal },
      );
      return data.jobs
        .filter((j) => /(worldwide|anywhere|brazil|brasil|latam|latin america|americas)/i.test(j.candidate_required_location))
        .map((j) => ({
          externalId: String(j.id),
          title: j.title,
          company: j.company_name,
          description: j.description,
          location: j.candidate_required_location,
          applyUrl: j.url,
          sourceUrl: j.url,
          publishedAt: new Date(j.publication_date),
          labels: j.tags,
          workMode: 'REMOTE' as const,
        }));
    },
  };
}
