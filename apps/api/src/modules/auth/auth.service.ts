import bcrypt from 'bcryptjs';
import type { User } from '@prisma/client';
import { env } from '../../config/env.js';
import { conflict, unauthorized } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { generateRefreshToken, hashRefreshToken, signAccessToken } from './tokens.js';

const BCRYPT_ROUNDS = 12;
// Hash fixo para equalizar o tempo de resposta quando o e-mail não existe
let dummyHash: string | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('devradar-timing-guard', BCRYPT_ROUNDS));

export function publicUser(user: Pick<User, 'id' | 'name' | 'email' | 'role' | 'createdAt'>) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

async function issueSession(user: User) {
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  await prisma.refreshToken.create({
    data: { tokenHash: hashRefreshToken(refreshToken), userId: user.id, expiresAt },
  });
  return {
    user: publicUser(user),
    accessToken: signAccessToken({ id: user.id, role: user.role, email: user.email }),
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

export async function register(input: { name: string; email: string; password: string }) {
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw conflict('Já existe uma conta com este e-mail');
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    },
  });
  return issueSession(user);
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = await bcrypt.compare(input.password, user?.passwordHash ?? getDummyHash());
  if (!user || !ok) throw unauthorized('E-mail ou senha incorretos');
  return issueSession(user);
}

/** Rotação de refresh token: o token usado é revogado e um novo é emitido. */
export async function refresh(token: string) {
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashRefreshToken(token) },
    include: { user: true },
  });
  if (!stored || stored.expiresAt < new Date()) throw unauthorized('Sessão expirada');
  if (stored.revokedAt) {
    // Reuso de token revogado indica possível vazamento: revoga todas as sessões
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw unauthorized('Sessão inválida');
  }
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  return issueSession(stored.user);
}

export async function logout(token: string | undefined) {
  if (!token) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashRefreshToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
