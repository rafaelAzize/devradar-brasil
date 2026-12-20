import { fetchJson } from '../http.js';
import type { JobSourceConnector, RawJob } from '../types.js';

type GithubIssue = {
  id: number;
  number: number;
  title: string;
  state: 'open' | 'closed';
  body: string | null;
  html_url: string;
  created_at: string;
  labels: Array<{ name: string } | string>;
  pull_request?: unknown;
  user: { login: string } | null;
};

const URL_REGEX = /https?:\/\/[^\s)<>\]"']+/g;
const APPLY_HINT = /(candidat|aplicar|apply|inscri|vaga|gupy|lever|greenhouse|workable|kenoby|solides|recrutei|inhire|jobs?\.)/i;

/** Extrai o link de candidatura do corpo da issue, priorizando seções "Como se candidatar". */
export function extractApplyUrl(body: string): string | null {
  const section = body.split(/#+\s*(como se candidatar|candidatura|como aplicar|how to apply)/i)[2];
  const candidates = [...(section ?? '').matchAll(URL_REGEX), ...body.matchAll(URL_REGEX)].map((m) =>
    m[0].replace(/[.,;:]+$/, ''),
  );
  return candidates.find((u) => APPLY_HINT.test(u) && !u.includes('github.com')) ?? candidates.find((u) => !u.includes('github.com')) ?? null;
}

/** Títulos nesses repositórios seguem o padrão "[Local] Cargo na Empresa". */
export function parseIssueTitle(title: string): { title: string; company: string; location: string | null } {
  const tags = [...title.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]!.trim());
  const clean = title.replace(/\[[^\]]+\]/g, '').replace(/\s+/g, ' ').trim();
  const match = clean.match(/^(.*?)\s+(?:na|no|at|@|-|–|\|)\s+(.+)$/i);
  return {
    title: (match?.[1] ?? clean).trim() || clean,
    company: (match?.[2] ?? 'Empresa não informada').trim(),
    location: tags.join(' / ') || null,
  };
}

/**
 * Repositórios comunitários brasileiros que publicam vagas como issues no GitHub
 * (ex.: frontendbr/vagas, backend-br/vagas). Usa a API REST oficial do GitHub,
 * respeitando seus limites de requisição e os termos de uso da plataforma.
 */
export function githubIssuesConnector(repo: string, token?: string, sinceDays = 60): JobSourceConnector {
  return {
    key: `github:${repo}`,
    name: `GitHub · ${repo}`,
    kind: 'github-issues',
    url: `https://github.com/${repo}/issues`,
    terms: 'API REST pública do GitHub; conteúdo publicado pela comunidade no repositório.',
    async fetchJobs(signal) {
      const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const since = new Date(Date.now() - sinceDays * 86_400_000).toISOString();
      const jobs: RawJob[] = [];
      for (let page = 1; page <= 3; page++) {
        const issues = await fetchJson<GithubIssue[]>(
          `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&page=${page}&since=${since}&sort=created`,
          { headers, signal },
        );
        for (const issue of issues) {
          if (issue.pull_request || !issue.body) continue;
          const applyUrl = extractApplyUrl(issue.body) ?? issue.html_url;
          const parsed = parseIssueTitle(issue.title);
          jobs.push({
            externalId: String(issue.id),
            title: parsed.title,
            company: parsed.company,
            description: issue.body,
            location: parsed.location,
            applyUrl,
            sourceUrl: issue.html_url,
            publishedAt: new Date(issue.created_at),
            labels: issue.labels.map((l) => (typeof l === 'string' ? l : l.name)),
            // Repositórios comunitários fecham a issue quando a vaga é preenchida
            closed: issue.state === 'closed',
          });
        }
        if (issues.length < 100) break;
      }
      return jobs;
    },
  };
}
