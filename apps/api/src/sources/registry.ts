import { env } from '../config/env.js';
import { ashbyConnector } from './connectors/ashby.js';
import { githubIssuesConnector } from './connectors/github-issues.js';
import { greenhouseConnector } from './connectors/greenhouse.js';
import { leverConnector } from './connectors/lever.js';
import { recruiteeConnector } from './connectors/recruitee.js';
import { remotiveConnector } from './connectors/remotive.js';
import { smartRecruitersConnector } from './connectors/smartrecruiters.js';
import { workableConnector } from './connectors/workable.js';
import type { JobSourceConnector } from './types.js';

/** Monta a lista de conectores habilitados a partir das variáveis de ambiente. */
export function buildConnectors(): JobSourceConnector[] {
  return [
    ...env.GITHUB_JOB_REPOS.map((repo) => githubIssuesConnector(repo, env.GITHUB_TOKEN, env.JOB_MAX_AGE_DAYS)),
    ...env.GREENHOUSE_BOARDS.map((board) => greenhouseConnector(board)),
    ...env.LEVER_COMPANIES.map((company) => leverConnector(company)),
    ...env.ASHBY_BOARDS.map((board) => ashbyConnector(board)),
    ...env.SMARTRECRUITERS_COMPANIES.map((company) => smartRecruitersConnector(company)),
    ...env.WORKABLE_ACCOUNTS.map((account) => workableConnector(account)),
    ...env.RECRUITEE_COMPANIES.map((company) => recruiteeConnector(company)),
    ...(env.REMOTIVE_ENABLED ? [remotiveConnector()] : []),
  ];
}
