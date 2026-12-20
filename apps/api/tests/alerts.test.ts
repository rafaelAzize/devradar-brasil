import { describe, expect, it } from 'vitest';
import { jobMatchesAlert } from '../src/modules/alerts/alerts.matcher.js';

const job = {
  title: 'Estágio Front-end',
  company: 'Acme',
  description: 'Trabalhe com React e TypeScript',
  technologies: ['react', 'typescript'],
  seniority: 'INTERNSHIP' as const,
  workMode: 'REMOTE' as const,
  noExperience: true,
  city: null,
  state: null,
  location: 'Remoto',
};
const empty = { query: null, technologies: [], seniorities: [], workModes: [], location: null, noExperienceOnly: false };

describe('jobMatchesAlert', () => {
  it('alerta vazio casa com qualquer vaga', () => {
    expect(jobMatchesAlert(job, empty)).toBe(true);
  });
  it('filtra por tecnologia, senioridade e modalidade', () => {
    expect(jobMatchesAlert(job, { ...empty, technologies: ['react'], seniorities: ['INTERNSHIP'], workModes: ['REMOTE'] })).toBe(true);
    expect(jobMatchesAlert(job, { ...empty, technologies: ['java'] })).toBe(false);
    expect(jobMatchesAlert(job, { ...empty, seniorities: ['JUNIOR'] })).toBe(false);
  });
  it('filtra por termo de busca e localização', () => {
    expect(jobMatchesAlert(job, { ...empty, query: 'front-end acme' })).toBe(true);
    expect(jobMatchesAlert(job, { ...empty, query: 'python' })).toBe(false);
    expect(jobMatchesAlert(job, { ...empty, location: 'remoto' })).toBe(true);
    expect(jobMatchesAlert(job, { ...empty, location: 'Recife' })).toBe(false);
  });
});
