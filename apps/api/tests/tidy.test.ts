import { describe, expect, it } from 'vitest';
import { tidyJobTitle, tidyLocation } from '../src/lib/text.js';

describe('tidyJobTitle', () => {
  it('converte CAIXA ALTA preservando siglas e remove códigos de requisição', () => {
    expect(tidyJobTitle('CHASSIS ELECTRONICS ENGINEER JR (36597) - BETIM/MG')).toBe('Chassis Electronics Engineer JR - Betim/MG');
    expect(tidyJobTitle('JUNIOR TO MID-LEVEL - EDI DEVELOPER ANALYST - 36483')).toBe('Junior to Mid-Level - EDI Developer Analyst');
  });
  it('preserva anos e títulos já bem escritos', () => {
    expect(tidyJobTitle('Programa Trainee 2027')).toBe('Programa Trainee 2027');
    expect(tidyJobTitle('Estágio em SRE | Equipe GoldenBridge')).toBe('Estágio em SRE | Equipe GoldenBridge');
  });
});

describe('tidyLocation', () => {
  it('remove partes vazias', () => expect(tidyLocation('São Carlos, , Brazil')).toBe('São Carlos, Brazil'));
});
