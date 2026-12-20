import { fetchJson } from '../http.js';
import type { JobSourceConnector, RawJob } from '../types.js';

type AshbyResponse = {
  jobs: Array<{
    id: string;
    title: string;
    location?: string;
    secondaryLocations?: Array<{ location?: string }>;
    isRemote?: boolean;
    workplaceType?: 'OnSite' | 'Remote' | 'Hybrid' | null;
    employmentType?: string;
    publishedAt?: string;
    isListed?: boolean;
    jobUrl: string;
    applyUrl?: string;
    descriptionPlain?: string;
    descriptionHtml?: string;
    address?: { postalAddress?: { addressCountry?: string; addressRegion?: string; addressLocality?: string } };
  }>;
};

/**
 * Ashby Public Job Posting API (somente leitura, sem autenticação).
 * https://developers.ashbyhq.com/docs/public-job-posting-api
 */
export function ashbyConnector(board: string): JobSourceConnector {
  return {
    key: `ashby:${board}`,
    name: `Ashby · ${board}`,
    kind: 'ashby',
    url: `https://jobs.ashbyhq.com/${board}`,
    terms: 'Public Job Posting API do Ashby, destinada à divulgação das vagas da empresa.',
    async fetchJobs(signal) {
      const data = await fetchJson<AshbyResponse>(
        `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}`,
        { signal },
      );
      return data.jobs
        .filter((j) => j.isListed !== false)
        .map((j): RawJob => {
          const addr = j.address?.postalAddress;
          const location = [j.location, addr?.addressLocality, addr?.addressRegion, addr?.addressCountry, ...(j.secondaryLocations ?? []).map((l) => l.location)]
            .filter(Boolean)
            .join(' · ');
          return {
            externalId: j.id,
            title: j.title,
            company: board,
            description: j.descriptionPlain ?? j.descriptionHtml ?? '',
            location,
            applyUrl: j.applyUrl ?? j.jobUrl,
            sourceUrl: j.jobUrl,
            publishedAt: j.publishedAt ? new Date(j.publishedAt) : new Date(),
            labels: [j.employmentType].filter((x): x is string => Boolean(x)),
            workMode: j.workplaceType === 'Remote' || j.isRemote ? 'REMOTE' : j.workplaceType === 'Hybrid' ? 'HYBRID' : j.workplaceType === 'OnSite' ? 'ONSITE' : undefined,
            seniority: j.employmentType === 'Intern' ? 'INTERNSHIP' : undefined,
          };
        });
    },
  };
}
