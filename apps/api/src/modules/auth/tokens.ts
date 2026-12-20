import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../../config/env.js';

export type AccessPayload = { id: string; role: Role; email: string };

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign({ role: payload.role, email: payload.email }, env.JWT_ACCESS_SECRET, {
    subject: payload.id,
    expiresIn: env.ACCESS_TOKEN_TTL as SignOptions['expiresIn'],
    issuer: 'devradar-api',
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'devradar-api' }) as jwt.JwtPayload;
  if (!decoded.sub || typeof decoded.role !== 'string') throw new Error('Token inválido');
  return { id: decoded.sub, role: decoded.role as Role, email: String(decoded.email) };
}

/** Refresh tokens são opacos e aleatórios; somente o hash HMAC é persistido. */
export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export function hashRefreshToken(token: string): string {
  return crypto.createHmac('sha256', env.JWT_REFRESH_SECRET).update(token).digest('hex');
}
