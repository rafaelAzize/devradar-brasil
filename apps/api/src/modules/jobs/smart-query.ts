import type { Seniority, WorkMode } from '@prisma/client';
import { normalizeText } from '../../lib/text.js';
import { BR_STATES, parseLocation } from '../../sources/classify.js';
import { TECHNOLOGIES } from '../../sources/technologies.js';

export type SmartQuery = {
  terms: string[];
  technologies: string[];
  seniorities: Seniority[];
  workModes: WorkMode[];
  state: string | null;
  noExperience: boolean;
};

const SENIORITY_WORDS: Array<[RegExp, Seniority]> = [
  [/\b(estagio|estagiari[oa]|estag|intern(ship)?)\b/g, 'INTERNSHIP'],
  [/\btrainee\b/g, 'TRAINEE'],
  [/\b(junior|jr)\b/g, 'JUNIOR'],
];
const MODE_WORDS: Array<[RegExp, WorkMode]> = [
  [/\b(remoto|remota|remote|home ?office)\b/g, 'REMOTE'],
  [/\b(hibrido|hibrida|hybrid)\b/g, 'HYBRID'],
  [/\b(presencial|onsite)\b/g, 'ONSITE'],
];
const NO_EXP = /\b(sem experiencia|primeiro emprego|no experience)\b/g;
const FILLER = /\b(vaga|vagas|de|da|do|em|para|com|e|ou|dev|desenvolvedor|desenvolvedora|pessoa)\b/g;

/**
 * Busca inteligente: interpreta linguagem natural como
 * "estágio react remoto em SP sem experiência" em filtros estruturados + termos livres.
 */
export function parseSmartQuery(input: string): SmartQuery {
  let text = ` ${normalizeText(input)} `;
  const result: SmartQuery = { terms: [], technologies: [], seniorities: [], workModes: [], state: null, noExperience: false };

  if (NO_EXP.test(text)) {
    result.noExperience = true;
    text = text.replace(NO_EXP, ' ');
  }
  for (const [pattern, level] of SENIORITY_WORDS) {
    if (pattern.test(text)) result.seniorities.push(level);
    text = text.replace(pattern, ' ');
  }
  for (const [pattern, mode] of MODE_WORDS) {
    if (pattern.test(text)) result.workModes.push(mode);
    text = text.replace(pattern, ' ');
  }
  // tecnologias mais específicas primeiro (ex.: "react native" antes de "react")
  const techs = [...TECHNOLOGIES].sort((a, b) => b.slug.length - a.slug.length);
  for (const tech of techs) {
    for (const pattern of tech.patterns) {
      const global = new RegExp(pattern.source, 'g');
      if (global.test(text)) {
        if (!result.technologies.includes(tech.slug)) result.technologies.push(tech.slug);
        text = text.replace(global, ' ');
      }
    }
  }
  // UF: "em sp", "no rj" ou sigla em maiúsculas ("SP"); "GO" é ambíguo com a linguagem Go
  const ufMatch =
    text.match(/\b(?:em|no|na)\s+([a-z]{2})\b/)?.[1]?.toUpperCase() ??
    input.match(/\b([A-Z]{2})\b/)?.[1];
  if (ufMatch && ufMatch in BR_STATES && !(ufMatch === 'GO' && !/\b(?:em|no|na)\s+go\b/.test(text))) {
    result.state = ufMatch;
    text = text.replace(new RegExp(`\\b${ufMatch.toLowerCase()}\\b`, 'g'), ' ');
  } else {
    const loc = parseLocation(text);
    if (loc.city && loc.state) {
      result.state = loc.state;
      text = text.replace(normalizeText(loc.city), ' ');
    }
  }

  result.terms = text
    .replace(FILLER, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9+#.]/g, ''))
    .filter((t) => t.length >= 2)
    .slice(0, 6);
  return result;
}
