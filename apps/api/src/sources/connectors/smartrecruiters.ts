import { fetchJson } from '../http.js';
import type { JobSourceConnector, RawJob } from '../types.js';

type Posting = {
  id: string;
  name: string;
  releasedDate: string;
  company: { name: string; identifier: string };
  location: { city?: string; region?: string; country?: string; remote?: boolean; hybrid?: boolean; fullLocation?: string };
  experienceLevel?: { id: string; label: string };
  typeOfEmployment?: { label?: string };
};
type PostingDetail = Posting & {
  applyUrl?: string;
  postingUrl?: string;
  jobAd?: { sections?: Record<string, { title?: string; text?: string }> };
};

const ENTRY_LEVELS = new Set(['internship', 'entry_level', 'associate', 'not_applicable']);

/**
 * SmartRecruiters Posting API — endpoint público para sites de carreira.
 * https://developers.smartrecruiters.com/docs/posting-api
 * Busca a lista e só baixa os detalhes das vagas no Brasil com nível de entrada (poupa requisições).
 */
export function smartRecruitersConnector(company: string): JobSourceConnector {
  return {
    key: `smartrecruiters:${company}`,
    name: `SmartRecruiters · ${company}`,
    kind: 'smartrecruiters',
    url: `https://jobs.smartrecruiters.com/${company}`,
    terms: 'Posting API pública do SmartRecruiters (somente leitura).',
    async fetchJobs(signal) {
      const postings: Posting[] = [];
      for (let offset = 0; offset < 1000; offset += 100) {
        const page = await fetchJson<{ content: Posting[]; totalFound: number }>(
          `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(company)}/postings?limit=100&offset=${offset}&country=br`,
          { signal },
        );
        postings.push(...page.content);
        if (offset + 100 >= page.totalFound) break;
      }
      const candidates = postings.filter((p) => !p.experienceLevel || ENTRY_LEVELS.has(p.experienceLevel.id) || /(est[aá]gi|trainee|j[uú]nior|jr\b|intern)/i.test(p.name));
      const jobs: RawJob[] = [];
      for (const p of candidates.slice(0, 60)) {
        const d = await fetchJson<PostingDetail>(
          `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(company)}/postings/${p.id}`,
          { signal },
        );
        const sections = Object.values(d.jobAd?.sections ?? {}).map((s) => [s.title, s.text].filter(Boolean).join('\n'));
        jobs.push({
          externalId: p.id,
          title: p.name,
          company: p.company.name || company,
          description: sections.join('\n\n'),
          location: p.location.fullLocation ?? [p.location.city, p.location.region, p.location.country].filter(Boolean).join(', '),
          applyUrl: d.applyUrl ?? d.postingUrl ?? `https://jobs.smartrecruiters.com/${company}/${p.id}`,
          sourceUrl: d.postingUrl ?? `https://jobs.smartrecruiters.com/${company}/${p.id}`,
          publishedAt: new Date(p.releasedDate),
          labels: [p.experienceLevel?.label, p.typeOfEmployment?.label].filter((x): x is string => Boolean(x)),
          workMode: p.location.remote ? 'REMOTE' : p.location.hybrid ? 'HYBRID' : undefined,
          seniority: p.experienceLevel?.id === 'internship' ? 'INTERNSHIP' : p.experienceLevel?.id === 'entry_level' ? 'JUNIOR' : undefined,
        });
      }
      return jobs;
    },
  };
}
