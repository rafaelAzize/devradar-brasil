import { describe, expect, it } from 'vitest';
import { extractApplyUrl, parseIssueTitle } from '../src/sources/connectors/github-issues.js';
import { normalizeRawJob } from '../src/sources/normalize.js';
import type { RawJob } from '../src/sources/types.js';

const base: RawJob = {
  externalId: '1',
  title: 'Desenvolvedor React Júnior',
  company: 'Acme',
  description: '<p>Vaga remota para quem está começando. Sem experiência prévia necessária.</p>',
  location: 'Remoto - Brasil',
  applyUrl: 'https://acme.gupy.io/jobs/1',
  publishedAt: new Date('2026-12-01'),
};

describe('normalizeRawJob', () => {
  it('normaliza uma vaga júnior válida', () => {
    const result = normalizeRawJob(base, { kind: 'greenhouse' });
    expect('job' in result).toBe(true);
    if (!('job' in result)) return;
    expect(result.job).toMatchObject({
      seniority: 'JUNIOR',
      workMode: 'REMOTE',
      noExperience: true,
      technologies: ['react'],
    });
    expect(result.job.description).not.toContain('<p>');
  });

  it('descarta vagas sênior', () => {
    expect(normalizeRawJob({ ...base, title: 'Senior Engineer' }, { kind: 'greenhouse' })).toEqual({ skip: 'seniority' });
  });

  it('descarta vagas fora do Brasil em fontes internacionais', () => {
    expect(normalizeRawJob({ ...base, location: 'Berlin, Germany', description: 'on-site' }, { kind: 'lever' })).toEqual({
      skip: 'location',
    });
  });

  it('descarta links de candidatura inseguros', () => {
    expect(normalizeRawJob({ ...base, applyUrl: 'javascript:alert(1)' }, { kind: 'lever' })).toEqual({ skip: 'invalid' });
  });

  it('descarta vagas já expiradas', () => {
    expect(normalizeRawJob({ ...base, expiresAt: new Date('2020-01-01') }, { kind: 'lever' })).toEqual({ skip: 'expired' });
  });
});

describe('GitHub issues parser', () => {
  it('interpreta título no padrão da comunidade', () => {
    expect(parseIssueTitle('[São Paulo] Desenvolvedor Front-end Júnior na Acme')).toEqual({
      title: 'Desenvolvedor Front-end Júnior',
      company: 'Acme',
      location: 'São Paulo',
    });
  });

  it('extrai link de candidatura da seção específica', () => {
    const body = `## Descrição\nVeja https://github.com/acme\n## Como se candidatar\nAcesse https://acme.gupy.io/jobs/123.`;
    expect(extractApplyUrl(body)).toBe('https://acme.gupy.io/jobs/123');
  });
});

describe('filtro de localização em repositórios comunitários', () => {
  it('descarta vaga presencial no exterior', () => {
    expect(normalizeRawJob({ ...base, location: 'Cidade do México, México', description: 'presencial' }, { kind: 'github-issues' })).toEqual({
      skip: 'location',
    });
  });
  it('aceita vaga sem localização informada', () => {
    expect('job' in normalizeRawJob({ ...base, location: null }, { kind: 'github-issues' })).toBe(true);
  });
});
