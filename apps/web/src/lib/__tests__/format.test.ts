import { formatSalary, jobLocation, safeHref } from '../format';

describe('safeHref', () => {
  it('bloqueia protocolos perigosos', () => {
    expect(safeHref('javascript:alert(1)')).toBeUndefined();
    expect(safeHref('data:text/html,x')).toBeUndefined();
    expect(safeHref('https://empresa.com/vaga')).toBe('https://empresa.com/vaga');
  });
});

describe('formatSalary', () => {
  it('formata faixas em reais', () => {
    expect(formatSalary(2000, 3000)).toMatch(/R\$\s?2\.000.*R\$\s?3\.000/);
    expect(formatSalary(null, null)).toBeNull();
  });
});

describe('jobLocation', () => {
  it('prioriza cidade e UF', () => {
    expect(jobLocation({ workMode: 'ONSITE', city: 'Recife', state: 'PE', location: 'x' })).toBe('Recife, PE');
    expect(jobLocation({ workMode: 'REMOTE', city: null, state: null, location: null })).toBe('Brasil');
  });
});

import { fillDays } from '@/components/charts/Bars';

describe('fillDays', () => {
  it('completa os dias sem dados com zero', () => {
    const out = fillDays([{ day: '2026-12-18', count: 3 }], 5, new Date(2026, 11, 20));
    expect(out.map((p) => p.count)).toEqual([0, 0, 3, 0, 0]);
    expect(out[4]!.day).toBe('2026-12-20');
  });
});
