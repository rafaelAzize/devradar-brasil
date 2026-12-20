/** Remove acentos e normaliza para comparação. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

/**
 * Converte HTML/Markdown de fontes externas em texto puro seguro.
 * Armazenamos apenas texto: o front-end nunca injeta HTML, eliminando XSS persistente.
 */
export function toPlainText(input: string, maxLength = 20000): string {
  let text = input
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\s*\/\s*(p|div|li|h[1-6]|tr|ul|ol)\s*>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '');

  // Decodifica entidades (duas passagens para HTML duplamente escapado, comum em APIs)
  for (let i = 0; i < 2; i++) {
    text = text
      .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m)
      .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
    if (/<[a-z/][^>]*>/i.test(text)) text = text.replace(/<[^>]+>/g, '');
  }

  text = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // imagens markdown
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)') // links markdown
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text.slice(0, maxLength);
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

const KEEP_UPPER = new Set(['TI', 'IT', 'QA', 'UX', 'UI', 'BI', 'IA', 'AI', 'ML', 'SRE', 'SAP', 'AWS', 'GCP', 'API', 'EDI', 'ERP', 'CRM', 'SQL', 'PCD', 'PJ', 'CLT', 'SP', 'RJ', 'MG', 'PR', 'SC', 'RS', 'BA', 'PE', 'CE', 'DF', 'GO', 'ES', 'PB', 'RN', 'AL', 'SE', 'PI', 'MA', 'PA', 'AM', 'MT', 'MS', 'RO', 'RR', 'AP', 'AC', 'JR', 'SR', 'BTG', 'XP', 'C6', 'iOS', 'NET', '.NET']);
const LOWER_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'com', 'a', 'o', 'of', 'and', 'in', 'to', 'the', 'for']);

/**
 * Deixa títulos de vagas legíveis: converte CAIXA ALTA em caixa de título (preservando siglas)
 * e remove códigos internos de requisição, como "(36597)" ou "- 36483".
 */
export function tidyJobTitle(title: string): string {
  // Códigos de requisição: '(36597)', '- 36483', 'REQ 12345'. Anos como '2027' são preservados.
  let t = title.replace(/\s*(?:\(\s*(?:req\.?\s*#?\s*)?\d{4,}\s*\)|\b(?:req\.?\s*#?\s*)\d{4,}\b|\b(?!(?:19|20)\d{2}\b)\d{5,}\b)/gi, ' ').replace(/\s+[-–|]\s*$/g, '');
  const letters = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
  const upper = letters.replace(/[^A-ZÀ-Þ]/g, '');
  if (letters.length > 6 && upper.length / letters.length > 0.8) {
    t = t
      .toLowerCase()
      .split(/(\s+|[-–/|()])/)
      .map((w, i) => {
        if (!w.trim()) return w;
        const up = w.toUpperCase();
        if (KEEP_UPPER.has(up)) return up;
        if (i > 0 && LOWER_WORDS.has(w)) return w;
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join('');
  }
  return t.replace(/\s+([,.)])/g, '$1').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/\s+[-–|]\s*$/, '').trim();
}

/** Limpa localizações como "São Carlos, , Brazil" → "São Carlos, Brazil". */
export function tidyLocation(location: string): string {
  return location
    .split(/\s*,\s*/)
    .filter(Boolean)
    .join(', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
