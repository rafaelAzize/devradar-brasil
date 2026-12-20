import type { Seniority, WorkMode } from '@prisma/client';
import { normalizeText } from '../lib/text.js';
import { TECHNOLOGIES } from './technologies.js';

export function detectTechnologies(...texts: Array<string | null | undefined>): string[] {
  const haystack = normalizeText(texts.filter(Boolean).join(' \n '));
  const found = TECHNOLOGIES.filter((tech) => tech.patterns.some((p) => p.test(haystack))).map((t) => t.slug);
  // "Java" casa com "javascript" apenas se escrito isolado; react-native implica react
  return [...new Set(found)];
}

const SENIORITY_RULES: Array<{ level: Seniority; pattern: RegExp }> = [
  { level: 'INTERNSHIP', pattern: /(^|[^a-z])(estagi|internship|interns?([^a-z]|$)|co-op([^a-z]|$))/ },
  { level: 'TRAINEE', pattern: /(^|[^a-z])trainee/ },
  { level: 'JUNIOR', pattern: /(^|[^a-z])(junior|jr\.?|entry[- ]level|iniciante|aprendiz|graduate|early career)([^a-z]|$)/ },
  { level: 'SENIOR', pattern: /(^|[^a-z])(senior|sr\.?|especialista|staff|principal|lead|tech lead|lider)([^a-z]|$)/ },
  { level: 'MID', pattern: /(^|[^a-z])(pleno|pl\.?|mid[- ]level|intermediate)([^a-z]|$)/ },
];

/** Classifica a senioridade, priorizando título e depois labels/tags. */
export function detectSeniority(title: string, labels: string[] = []): Seniority {
  for (const source of [title, labels.join(' ')]) {
    const text = normalizeText(source);
    for (const rule of SENIORITY_RULES) if (rule.pattern.test(text)) return rule.level;
  }
  return 'UNKNOWN';
}

export function detectWorkMode(...texts: Array<string | null | undefined>): WorkMode {
  const text = normalizeText(texts.filter(Boolean).join(' '));
  if (/(^|[^a-z])(hibrido|hybrid)([^a-z]|$)/.test(text)) return 'HYBRID';
  if (/(^|[^a-z])(remoto|remote|home ?office|anywhere|100% remoto|trabalho remoto)([^a-z]|$)/.test(text)) return 'REMOTE';
  if (/(^|[^a-z])(presencial|on-?site|in-office|no escritorio)([^a-z]|$)/.test(text)) return 'ONSITE';
  return 'UNKNOWN';
}

const NO_EXPERIENCE_PATTERNS = [
  /sem (necessidade de )?experiencia/,
  /nao (e )?(necessari[ao]|exigid[ao]|obrigatori[ao]) experiencia/,
  /experiencia (previa )?(nao (e )?(necessaria|obrigatoria|exigida))/,
  /no (prior )?experience (required|needed|necessary)/,
  /primeiro emprego/,
  /0 anos de experiencia/,
];

/** Identifica vagas que explicitamente não exigem experiência (estágios contam por padrão). */
export function detectNoExperience(seniority: Seniority, ...texts: Array<string | null | undefined>): boolean {
  if (seniority === 'INTERNSHIP') return true;
  const text = normalizeText(texts.filter(Boolean).join(' '));
  return NO_EXPERIENCE_PATTERNS.some((p) => p.test(text));
}

export const BR_STATES: Record<string, string> = {
  AC: 'acre', AL: 'alagoas', AP: 'amapa', AM: 'amazonas', BA: 'bahia', CE: 'ceara', DF: 'distrito federal',
  ES: 'espirito santo', GO: 'goias', MA: 'maranhao', MT: 'mato grosso', MS: 'mato grosso do sul',
  MG: 'minas gerais', PA: 'para', PB: 'paraiba', PR: 'parana', PE: 'pernambuco', PI: 'piaui',
  RJ: 'rio de janeiro', RN: 'rio grande do norte', RS: 'rio grande do sul', RO: 'rondonia', RR: 'roraima',
  SC: 'santa catarina', SP: 'sao paulo', SE: 'sergipe', TO: 'tocantins',
};

const CITY_STATE: Record<string, string> = {
  'sao paulo': 'SP', campinas: 'SP', 'rio de janeiro': 'RJ', 'belo horizonte': 'MG', curitiba: 'PR',
  'porto alegre': 'RS', florianopolis: 'SC', recife: 'PE', salvador: 'BA', fortaleza: 'CE', brasilia: 'DF',
  goiania: 'GO', manaus: 'AM', belem: 'PA', vitoria: 'ES', natal: 'RN', 'joao pessoa': 'PB',
  blumenau: 'SC', joinville: 'SC', londrina: 'PR', 'sao jose dos campos': 'SP', uberlandia: 'MG',
  'ribeirao preto': 'SP', sorocaba: 'SP', santos: 'SP', barueri: 'SP', osasco: 'SP',
};

const CITY_LABEL: Record<string, string> = {
  'sao paulo': 'São Paulo', 'rio de janeiro': 'Rio de Janeiro', 'belo horizonte': 'Belo Horizonte',
  florianopolis: 'Florianópolis', brasilia: 'Brasília', goiania: 'Goiânia', belem: 'Belém',
  vitoria: 'Vitória', 'joao pessoa': 'João Pessoa', 'sao jose dos campos': 'São José dos Campos',
  uberlandia: 'Uberlândia', 'ribeirao preto': 'Ribeirão Preto',
};

const titleCase = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase());

/** Extrai cidade/UF de um texto livre de localização. */
export function parseLocation(raw: string | null | undefined): { city: string | null; state: string | null; isBrazil: boolean } {
  if (!raw) return { city: null, state: null, isBrazil: false };
  const text = normalizeText(raw);
  let state: string | null = null;
  let city: string | null = null;

  for (const [name, uf] of Object.entries(CITY_STATE)) {
    if (text.includes(name)) {
      city = CITY_LABEL[name] ?? titleCase(name);
      state = uf;
      break;
    }
  }
  if (!state) {
    const ufMatch = raw.match(/(?:^|[\s,/(-])([A-Z]{2})(?:$|[\s,/)-])/);
    if (ufMatch?.[1] && ufMatch[1] in BR_STATES) state = ufMatch[1];
  }
  if (!state) {
    for (const [uf, name] of Object.entries(BR_STATES)) if (text.includes(name)) state = uf;
  }
  const isBrazil = Boolean(state) || /(brasil|brazil)/.test(text);
  return { city, state, isBrazil };
}

/** Senioridades que o DevRadar publica. */
export const TARGET_SENIORITIES: Seniority[] = ['INTERNSHIP', 'TRAINEE', 'JUNIOR'];

/**
 * Cargos de tecnologia. Repositórios de vagas dev já são só de tecnologia; já os sistemas de
 * recrutamento de empresas trazem todas as áreas (vendas, jurídico…), então lá o título precisa casar aqui.
 */
const TECH_ROLE =
  /(desenvolv|developer|\bdev\b|programador|software|engenheir[oa] de (dados|computacao|machine|ml|qa|devops|plataforma|sistemas|infra|seguranca|cloud|ia|ai)|engenharia de (software|dados|computacao|sistemas)|engineer|engineering intern|\bdados\b|\bdata\b|machine learning|inteligencia artificial|\b(ia|ai|ml|bi|ti|it|qa|sre|ux|ui)\b|quality assurance|testes? de software|devops|cloud|infraestrutura|seguranca da informacao|ciberseguranca|cyber|security|tecnologia|sistemas|front[- ]?end|back[- ]?end|full[- ]?stack|mobile|android|\bios\b|product design|analytics|cientista|scientist|\bweb\b|suporte tecnico|help ?desk|redes)/;

export function isTechRole(title: string): boolean {
  return TECH_ROLE.test(normalizeText(title));
}
