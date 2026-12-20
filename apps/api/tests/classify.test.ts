import { describe, expect, it } from 'vitest';
import {
  detectNoExperience,
  detectSeniority,
  detectTechnologies,
  detectWorkMode,
  parseLocation,
} from '../src/sources/classify.js';

describe('detectSeniority', () => {
  it.each([
    ['Estágio em Desenvolvimento Front-end', 'INTERNSHIP'],
    ['Programa Trainee Tech 2027', 'TRAINEE'],
    ['Desenvolvedor Back-end Jr.', 'JUNIOR'],
    ['Pessoa Desenvolvedora Júnior React', 'JUNIOR'],
    ['Senior Software Engineer', 'SENIOR'],
    ['Desenvolvedor Pleno Node', 'MID'],
    ['Desenvolvedor Fullstack', 'UNKNOWN'],
  ])('%s → %s', (title, expected) => {
    expect(detectSeniority(title)).toBe(expected);
  });

  it('usa labels quando o título é neutro', () => {
    expect(detectSeniority('Desenvolvedor Python', ['Júnior', 'Remoto'])).toBe('JUNIOR');
  });
});

describe('detectTechnologies', () => {
  it('reconhece tecnologias sem confundir Java com JavaScript', () => {
    const techs = detectTechnologies('Vaga React + TypeScript', 'Conhecimento em Node.js e JavaScript');
    expect(techs).toEqual(expect.arrayContaining(['react', 'typescript', 'nodejs', 'javascript']));
    expect(techs).not.toContain('java');
  });
  it('reconhece C# e .NET', () => {
    expect(detectTechnologies('Dev C# .NET Core')).toEqual(expect.arrayContaining(['csharp', 'dotnet']));
  });
});

describe('detectWorkMode', () => {
  it.each([
    ['100% Remoto', 'REMOTE'],
    ['Modelo híbrido em São Paulo', 'HYBRID'],
    ['Presencial - Curitiba', 'ONSITE'],
    ['São Paulo', 'UNKNOWN'],
  ])('%s → %s', (text, expected) => {
    expect(detectWorkMode(text)).toBe(expected);
  });
});

describe('detectNoExperience', () => {
  it('considera estágios como sem experiência', () => {
    expect(detectNoExperience('INTERNSHIP', '')).toBe(true);
  });
  it('detecta menções explícitas', () => {
    expect(detectNoExperience('JUNIOR', 'Não é necessário experiência prévia')).toBe(true);
    expect(detectNoExperience('JUNIOR', 'Ideal para primeiro emprego')).toBe(true);
    expect(detectNoExperience('JUNIOR', '1 ano de experiência com React')).toBe(false);
  });
});

describe('parseLocation', () => {
  it('extrai cidade e UF', () => {
    expect(parseLocation('São Paulo, SP')).toEqual({ city: 'São Paulo', state: 'SP', isBrazil: true });
    expect(parseLocation('Florianópolis')).toMatchObject({ state: 'SC' });
    expect(parseLocation('Remote - Brazil')).toMatchObject({ isBrazil: true, state: null });
    expect(parseLocation('Berlin, Germany').isBrazil).toBe(false);
  });
});
