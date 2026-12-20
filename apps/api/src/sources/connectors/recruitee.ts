import { fetchJson } from '../http.js';
import type { JobSourceConnector, RawJob } from '../types.js';

type RecruiteeResponse = {
  offers: Array<{
    id: number;
    title: string;
    company_name?: string;
    description?: string;
    requirements?: string;
    location?: string;
    city?: string;
    country?: string;
    remote?: boolean;
    hybrid?: boolean;
    careers_url: string;
    careers_apply_url?: string;
    published_at?: string;
    created_at?: string;
    experience_code?: string;
    employment_type_code?: string;
  }>;
};

/**
 * Recruitee Careers Site API — endpoint público das páginas de carreira.
 * https://docs.recruitee.com/reference/intro-to-careers-site-api
 */
export function recruiteeConnector(company: string): JobSourceConnector {
  return {
    key: `recruitee:${company}`,
    name: `Recruitee · ${company}`,
    kind: 'recruitee',
    url: `https://${company}.recruitee.com`,
    terms: 'Careers Site API pública do Recruitee (somente leitura).',
    async fetchJobs(signal) {
      const data = await fetchJson<RecruiteeResponse>(`https://${encodeURIComponent(company)}.recruitee.com/api/offers/`, { signal });
      return data.offers.map((o): RawJob => ({
        externalId: String(o.id),
        title: o.title,
        company: o.company_name ?? company,
        description: [o.description, o.requirements].filter(Boolean).join('\n\n'),
        location: o.location ?? [o.city, o.country].filter(Boolean).join(', '),
        applyUrl: o.careers_apply_url ?? o.careers_url,
        sourceUrl: o.careers_url,
        publishedAt: new Date(o.published_at ?? o.created_at ?? Date.now()),
        labels: [o.experience_code, o.employment_type_code].filter((x): x is string => Boolean(x)),
        workMode: o.remote ? 'REMOTE' : o.hybrid ? 'HYBRID' : undefined,
        seniority: o.experience_code === 'student_college' || o.employment_type_code === 'internship' ? 'INTERNSHIP' : o.experience_code === 'entry_level' ? 'JUNIOR' : undefined,
      }));
    },
  };
}
