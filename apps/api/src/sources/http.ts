const USER_AGENT = 'DevRadarBrasil/0.1 (+https://github.com/rafaelAzize/devradar-brasil)';

/** fetch com timeout, User-Agent identificável e retry exponencial simples. */
export async function fetchJson<T>(
  url: string,
  init: RequestInit & { retries?: number; timeoutMs?: number } = {},
): Promise<T> {
  const { retries = 2, timeoutMs = 15_000, headers, ...rest } = init;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...rest,
        signal: rest.signal ?? controller.signal,
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...headers },
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status} em ${url}`);
      }
      if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status} em ${url}`), { fatal: true });
      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
      if ((error as { fatal?: boolean }).fatal || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}
