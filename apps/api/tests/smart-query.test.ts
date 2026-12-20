import { describe, expect, it } from 'vitest';
import { parseSmartQuery } from '../src/modules/jobs/smart-query.js';

describe('parseSmartQuery', () => {
  it('interpreta linguagem natural em filtros', () => {
    const q = parseSmartQuery('estágio react remoto em SP sem experiência');
    expect(q.seniorities).toEqual(['INTERNSHIP']);
    expect(q.technologies).toEqual(['react']);
    expect(q.workModes).toEqual(['REMOTE']);
    expect(q.state).toBe('SP');
    expect(q.noExperience).toBe(true);
    expect(q.terms).toEqual([]);
  });

  it('prioriza tecnologias compostas', () => {
    expect(parseSmartQuery('react native junior').technologies).toEqual(['react-native']);
  });

  it('mantém termos livres', () => {
    const q = parseSmartQuery('nubank dados python');
    expect(q.technologies).toEqual(['python']);
    expect(q.terms).toEqual(['nubank', 'dados']);
  });

  it('reconhece cidade como UF', () => {
    expect(parseSmartQuery('junior em curitiba').state).toBe('PR');
  });
});
