import { describe, expect, it } from 'vitest';
import { checkApplyLink, classifyResponse, mapLimit } from '../src/sources/availability.js';

const base = { requestedUrl: 'https://empresa.gupy.io/jobs/123', finalUrl: 'https://empresa.gupy.io/jobs/123', status: 200, html: '<h1>Dev Júnior</h1>' };

describe('classifyResponse', () => {
  it('vaga aberta', () => {
    expect(classifyResponse(base).status).toBe('open');
  });
  it('404 e 410 indicam vaga encerrada', () => {
    expect(classifyResponse({ ...base, status: 404 }).status).toBe('closed');
    expect(classifyResponse({ ...base, status: 410 }).status).toBe('closed');
  });
  it('bloqueios e erros de servidor são inconclusivos', () => {
    expect(classifyResponse({ ...base, status: 403 }).status).toBe('unknown');
    expect(classifyResponse({ ...base, status: 503 }).status).toBe('unknown');
  });
  it('redirecionamento para página genérica indica vaga removida', () => {
    expect(classifyResponse({ ...base, finalUrl: 'https://empresa.gupy.io/' }).status).toBe('closed');
    expect(classifyResponse({ ...base, finalUrl: 'https://empresa.com/vagas' }).status).toBe('closed');
  });
  it('detecta mensagens de encerramento no HTML', () => {
    expect(classifyResponse({ ...base, html: '<p>Esta vaga não está mais disponível</p>' }).status).toBe('closed');
    expect(classifyResponse({ ...base, html: '<div>This position has been filled</div>' }).status).toBe('closed');
  });
  it('ignora textos dentro de scripts', () => {
    expect(classifyResponse({ ...base, html: '<script>const m = "vaga encerrada"</script><h1>Vaga</h1>' }).status).toBe('open');
  });
});

describe('checkApplyLink', () => {
  it('trata falha de rede como inconclusiva', async () => {
    const failing = (async () => {
      throw new Error('ECONNRESET');
    }) as unknown as typeof fetch;
    expect((await checkApplyLink('https://x.com/vaga', failing)).status).toBe('unknown');
  });
});

describe('mapLimit', () => {
  it('respeita o limite de concorrência e a ordem', async () => {
    let active = 0;
    let peak = 0;
    const out = await mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return n * 2;
    });
    expect(out).toEqual([2, 4, 6, 8, 10, 12]);
    expect(peak).toBeLessThanOrEqual(2);
  });
});
