import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const skip = () => env.NODE_ENV === 'test';
const message = { error: { code: 'RATE_LIMITED', message: 'Muitas requisições. Tente novamente em instantes.' } };

/** Limite global para a API pública. */
export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message,
  skip,
});

/** Limite estrito para login/cadastro (mitiga brute force). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message,
  skip,
});

/** Limite para envio comunitário de vagas. */
export const submitLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message,
  skip,
});
