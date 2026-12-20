import { describe, expect, it } from 'vitest';
import { isSafeHttpUrl, slugify, toPlainText } from '../src/lib/text.js';
import { jobFingerprint } from '../src/sources/dedupe.js';

describe('toPlainText', () => {
  it('remove scripts e tags, preservando o texto', () => {
    const out = toPlainText('<p>Olá <b>dev</b></p><script>alert(1)</script><ul><li>React</li></ul>');
    expect(out).not.toMatch(/<|script|alert/);
    expect(out).toContain('Olá dev');
    expect(out).toContain('• React');
  });
  it('decodifica HTML duplamente escapado', () => {
    expect(toPlainText('&lt;p&gt;Remoto &amp; CLT&lt;/p&gt;')).toBe('Remoto & CLT');
  });
  it('converte links markdown', () => {
    expect(toPlainText('[Aplicar](https://x.com/vaga)')).toBe('Aplicar (https://x.com/vaga)');
  });
});

describe('isSafeHttpUrl', () => {
  it('aceita apenas http(s)', () => {
    expect(isSafeHttpUrl('https://empresa.com/vaga')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,hi')).toBe(false);
  });
});

describe('slugify', () => {
  it('gera slugs sem acentos', () => {
    expect(slugify('Estágio em Engenharia de Dados — Itaú')).toBe('estagio-em-engenharia-de-dados-itau');
  });
});

describe('jobFingerprint', () => {
  it('identifica a mesma vaga com variações de escrita', () => {
    const a = jobFingerprint({ company: 'Acme Tecnologia LTDA', title: 'Desenvolvedor Front-end Jr', city: 'São Paulo' });
    const b = jobFingerprint({ company: 'ACME', title: '[Remoto] Front-end Júnior', city: 'sao paulo' });
    expect(a).toBe(b);
  });
  it('diferencia vagas distintas', () => {
    const a = jobFingerprint({ company: 'Acme', title: 'Front-end Júnior' });
    const b = jobFingerprint({ company: 'Acme', title: 'Back-end Júnior' });
    expect(a).not.toBe(b);
  });
});
