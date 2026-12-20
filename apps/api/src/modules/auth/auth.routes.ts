import { Router, type CookieOptions, type Response } from 'express';
import { isProduction } from '../../config/env.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rate-limit.js';
import { valid, validate } from '../../middleware/validate.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import * as auth from './auth.service.js';

export const REFRESH_COOKIE = 'drb_refresh';

const cookieOptions = (expires?: Date): CookieOptions => ({
  httpOnly: true,
  secure: isProduction,
  // Front (Vercel) e API (Render) ficam em domínios distintos em produção
  sameSite: isProduction ? 'none' : 'lax',
  path: '/api/auth',
  expires,
});

function sendSession(res: Response, session: Awaited<ReturnType<typeof auth.login>>, status = 200) {
  res.cookie(REFRESH_COOKIE, session.refreshToken, cookieOptions(session.refreshExpiresAt));
  res.status(status).json({ user: session.user, accessToken: session.accessToken });
}

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), async (req, res) => {
  sendSession(res, await auth.register(valid(req, 'body', registerSchema)), 201);
});

authRouter.post('/login', authLimiter, validate({ body: loginSchema }), async (req, res) => {
  sendSession(res, await auth.login(valid(req, 'body', loginSchema)));
});

authRouter.post('/refresh', async (req, res) => {
  // Cabeçalho customizado impede POSTs cross-site via formulário (CSRF)
  if (req.get('x-requested-with') !== 'devradar') throw badRequest('Cabeçalho obrigatório ausente');
  const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
  if (!token) {
    // Visitante anônimo: não é um erro, apenas não há sessão para restaurar
    res.status(204).end();
    return;
  }
  sendSession(res, await auth.refresh(token));
});

authRouter.post('/logout', async (req, res) => {
  await auth.logout(req.cookies?.[REFRESH_COOKIE] as string | undefined);
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw notFound('Usuário não encontrado');
  res.json({ user: auth.publicUser(user) });
});
