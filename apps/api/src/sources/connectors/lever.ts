import { fetchJson } from '../http.js';
import type { JobSourceConnector } from '../types.js';

type LeverPosting = {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl: string;
  createdAt: number;
  descriptionPlain?: string;
  additionalPlain?: string;
  categories: { location?: string; commitment?: string; team?: string };
  workplaceType?: 'remote' | 'hybrid' | 'onsite' | 'unspecified';
};

/**
 * Lever Postings API — API pública para sites de carreira.
 * https://github.com/lever/postings-api
 */
export function leverConnector(company: string): JobSourceConnector {
  return {
    key: `lever:${company}`,
    name: `Lever · ${company}`,
    kind: 'lever',
    url: `https://jobs.lever.co/${company}`,
    terms: 'Postings API pública do Lever (somente leitura).',
    async fetchJobs(signal) {
      const postings = await fetchJson<LeverPosting[]>(
        `https://api.lever.co/v0/postings/${encodeURIComponent(company)}?mode=json`,
        { signal },
      );
      return postings.map((p) => ({
        externalId: p.id,
        title: p.text,
        company,
        description: [p.descriptionPlain, p.additionalPlain].filter(Boolean).join('\n\n'),
        location: p.categories.location ?? null,
        applyUrl: p.applyUrl || p.hostedUrl,
        sourceUrl: p.hostedUrl,
        publishedAt: new Date(p.createdAt),
        labels: [p.categories.commitment, p.categories.team].filter((x): x is string => Boolean(x)),
        workMode:
          p.workplaceType === 'remote' ? 'REMOTE' : p.workplaceType === 'hybrid' ? 'HYBRID' : p.workplaceType === 'onsite' ? 'ONSITE' : undefined,
      }));
    },
  };
}
