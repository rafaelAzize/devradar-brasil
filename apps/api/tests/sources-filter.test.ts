import { describe, expect, it } from 'vitest';
import { detectSeniority, isTechRole } from '../src/sources/classify.js';
import { normalizeRawJob } from '../src/sources/normalize.js';
import type { RawJob } from '../src/sources/types.js';

const raw = (over: Partial<RawJob>): RawJob => ({
  externalId: '1',
  title: 'Desenvolvedor Júnior',
  company: 'Empresa',
  description: '',
  location: 'São Paulo, SP, Brasil',
  applyUrl: 'https://empresa.com/vagas/1',
  publishedAt: new Date(),
  ...over,
});

describe('isTechRole', () => {
  it.each(['Desenvolvedor Back-end Júnior', 'Estágio em Dados', 'Cientista de Dados Jr', 'Software Engineer Intern', 'Analista de QA Jr', 'Estágio em TI'])(
    'aceita %s',
    (t) => expect(isTechRole(t)).toBe(true),
  );
  it.each(['Vendedor Externo Júnior', 'Analista Jurídico Jr', 'Estágio em Engenharia de Compras', 'Analista de Contratos Junior'])(
    'recusa %s',
    (t) => expect(isTechRole(t)).toBe(false),
  );
});

describe('detectSeniority', () => {
  it('não confunde "internos" ou "international" com estágio', () => {
    expect(detectSeniority('Analista de Controles Internos Sênior')).toBe('SENIOR');
    expect(detectSeniority('International Sales Manager')).not.toBe('INTERNSHIP');
    expect(detectSeniority('Software Engineering Intern')).toBe('INTERNSHIP');
  });
});

describe('normalizeRawJob com fontes de empresas', () => {
  it('descarta cargos fora de tecnologia em ATS, mas não em repositórios dev', () => {
    const sales = raw({ title: 'Consultor Comercial Júnior' });
    expect(normalizeRawJob(sales, { kind: 'greenhouse' })).toEqual({ skip: 'role' });
    expect('job' in normalizeRawJob(sales, { kind: 'github-issues' })).toBe(true);
  });
  it('o título prevalece sobre o nível informado pelo ATS', () => {
    const r = raw({ title: 'Mid-level Data Engineer', seniority: 'JUNIOR' });
    expect(normalizeRawJob(r, { kind: 'smartrecruiters' })).toEqual({ skip: 'seniority' });
  });
  it('descarta bancos de talentos', () => {
    expect(normalizeRawJob(raw({ title: 'Banco de Talentos - Estágio em Tecnologia' }), { kind: 'greenhouse' })).toEqual({ skip: 'invalid' });
  });
});
