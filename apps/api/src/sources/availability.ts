/**
 * Verificação de disponibilidade do link oficial de candidatura.
 *
 * Só usamos sinais públicos e baratos: status HTTP, redirecionamentos e mensagens de
 * "vaga encerrada" presentes no HTML entregue pelo servidor. Páginas renderizadas apenas
 * no navegador (SPA) costumam responder 200 mesmo para vagas encerradas — por isso
 * combinamos esta checagem com a idade máxima da vaga e os reports da comunidade.
 */
export type LinkStatus = 'open' | 'closed' | 'unknown';
export type LinkCheck = { status: LinkStatus; reason: string };

const CLOSED_TEXT = [
  /vaga (encerrada|expirada|fechada|finalizada|pausada)/i,
  /(esta|essa) vaga (não está mais|nao esta mais|não existe|nao existe|foi encerrada)/i,
  /processo seletivo (encerrado|finalizado)/i,
  /não (está|esta) mais (aceitando|recebendo) candidaturas/i,
  /inscrições encerradas/i,
  /no longer (accepting applications|available|open)/i,
  /(job|position|posting) (is )?(no longer available|has been filled|has (been )?closed|not found)/i,
  /this job (has )?expired/i,
];

/** Caminhos genéricos para onde sites redirecionam quando a vaga some. */
const GENERIC_PATHS = /^\/(|jobs|vagas|careers|carreiras|oportunidades|search|404|not-found|job-not-found)\/?$/i;

export function classifyResponse(input: {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  html: string;
}): LinkCheck {
  if (input.status === 404 || input.status === 410) return { status: 'closed', reason: `HTTP ${input.status}` };
  if (input.status >= 400) return { status: 'unknown', reason: `HTTP ${input.status}` };

  const requested = new URL(input.requestedUrl);
  const final = new URL(input.finalUrl);
  if (requested.pathname !== final.pathname && GENERIC_PATHS.test(final.pathname) && !GENERIC_PATHS.test(requested.pathname)) {
    return { status: 'closed', reason: `redirecionado para ${final.pathname}` };
  }

  // Ignora scripts/estilos para não casar com textos de bundles JS
  const visible = input.html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .slice(0, 300_000);
  const match = CLOSED_TEXT.find((re) => re.test(visible));
  if (match) return { status: 'closed', reason: 'página informa que a vaga foi encerrada' };
  return { status: 'open', reason: 'ok' };
}

export async function checkApplyLink(url: string, fetchImpl: typeof fetch = fetch): Promise<LinkCheck> {
  try {
    const res = await fetchImpl(url, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'DevRadarBrasil/0.1 (+https://github.com/rafaelAzize/devradar-brasil; verificador de vagas)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(15_000),
    });
    const html = res.headers.get('content-type')?.includes('html') ? await res.text() : '';
    return classifyResponse({ requestedUrl: url, finalUrl: res.url || url, status: res.status, html });
  } catch (error) {
    return { status: 'unknown', reason: (error as Error).message };
  }
}

/** Executa tarefas com concorrência limitada (educado com os sites verificados). */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]!);
    }
  });
  await Promise.all(workers);
  return results;
}
