import { fetchJson } from '../http.js';
import type { JobSourceConnector, RawJob } from '../types.js';

type WorkableResponse = {
  name: string;
  jobs: Array<{
    title: string;
    shortcode: string;
    employment_type?: string;
    telecommuting?: boolean;
    url: string;
    application_url?: string;
    published_on?: string;
    created_at?: string;
    city?: string;
    state?: string;
    country?: string;
    experience?: string;
    description?: string;
    locations?: Array<{ country?: string; countryCode?: string; city?: string; region?: string }>;
  }>;
};

/**
 * Workable — endpoint público do widget de vagas usado em sites de carreira.
 * https://help.workable.com/hc/en-us/articles/115012771647
 */
export function workableConnector(account: string): JobSourceConnector {
  return {
    key: `workable:${account}`,
    name: `Workable · ${account}`,
    kind: 'workable',
    url: `https://apply.workable.com/${account}/`,
    terms: 'Widget público de vagas do Workable (somente leitura).',
    async fetchJobs(signal) {
      const data = await fetchJson<WorkableResponse>(
        `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(account)}?details=true`,
        { signal },
      );
      return data.jobs.map((j): RawJob => {
        const locs = j.locations?.length ? j.locations : [{ city: j.city, region: j.state, country: j.country }];
        return {
          externalId: j.shortcode,
          title: j.title,
          company: data.name || account,
          description: j.description ?? '',
          location: locs.map((l) => [l.city, l.region, l.country].filter(Boolean).join(', ')).join(' · '),
          applyUrl: j.application_url ?? j.url,
          sourceUrl: j.url,
          publishedAt: new Date(j.published_on ?? j.created_at ?? Date.now()),
          labels: [j.employment_type, j.experience].filter((x): x is string => Boolean(x)),
          workMode: j.telecommuting ? 'REMOTE' : undefined,
          seniority: /intern/i.test(j.employment_type ?? '') ? 'INTERNSHIP' : /entry/i.test(j.experience ?? '') ? 'JUNIOR' : undefined,
        };
      });
    },
  };
}
