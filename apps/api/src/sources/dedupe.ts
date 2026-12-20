import crypto from 'node:crypto';
import { normalizeText } from '../lib/text.js';

const STOPWORDS = /\b(vaga|para|de|da|do|em|a|o|e|the|for|at|pessoa|desenvolvedora?|developer|dev)\b/g;
const COMPANY_SUFFIX = /\b(ltda|s\.?a\.?|inc|me|eireli|tecnologia|technologies|tech|brasil|brazil)\b/g;

/**
 * Impressão digital para detectar a mesma vaga publicada em fontes diferentes.
 * Normaliza empresa + título (sem ruído/senioridade em formatos distintos) + cidade.
 */
export function jobFingerprint(input: { company: string; title: string; city?: string | null }): string {
  const company = normalizeText(input.company).replace(COMPANY_SUFFIX, '').replace(/[^a-z0-9]/g, '');
  const title = normalizeText(input.title)
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/\b(jr|junior)\b/g, 'junior')
    .replace(STOPWORDS, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ');
  const city = normalizeText(input.city ?? '').replace(/[^a-z]/g, '');
  return crypto.createHash('sha1').update(`${company}|${title}|${city}`).digest('hex');
}
