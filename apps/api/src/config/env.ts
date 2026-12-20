import { z } from 'zod';

// Carrega .env local (Node >= 20.12). Em produção as variáveis vêm do provedor.
if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
  try {
    process.loadEnvFile();
  } catch {
    // sem arquivo .env: segue com as variáveis do ambiente
  }
}

const csv = z
  .string()
  .optional()
  .transform((value) =>
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

const boolish = z
  .string()
  .optional()
  .transform((value) => value === 'true' || value === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  CORS_ORIGINS: csv,
  WEB_URL: z.string().url().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET deve ter ao menos 32 caracteres'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET deve ter ao menos 32 caracteres'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  SYNC_ENABLED: boolish,
  SYNC_CRON: z.string().default('0 */6 * * *'),
  JOB_STALE_DAYS: z.coerce.number().int().positive().default(10),
  COMMUNITY_JOB_TTL_DAYS: z.coerce.number().int().positive().default(45),
  JOB_MAX_AGE_DAYS: z.coerce.number().int().positive().default(60),
  LINK_CHECK_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  LINK_CHECK_INTERVAL_HOURS: z.coerce.number().int().positive().default(24),
  LINK_CHECK_BATCH: z.coerce.number().int().positive().max(500).default(80),
  REPORTS_TO_HIDE: z.coerce.number().int().positive().default(3),
  SYNC_ON_BOOT: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  GITHUB_TOKEN: z.string().optional(),
  GITHUB_JOB_REPOS: csv,
  GREENHOUSE_BOARDS: csv,
  LEVER_COMPANIES: csv,
  ASHBY_BOARDS: csv,
  SMARTRECRUITERS_COMPANIES: csv,
  WORKABLE_ACCOUNTS: csv,
  RECRUITEE_COMPANIES: csv,
  REMOTIVE_ENABLED: boolish,
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}`);
  }
  return parsed.data;
}

export const env = loadEnv();
export const isProduction = env.NODE_ENV === 'production';
