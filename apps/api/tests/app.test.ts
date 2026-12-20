import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/modules/auth/tokens.js';

const app = createApp();

describe('API HTTP', () => {
  it('lista tecnologias suportadas', async () => {
    const res = await request(app).get('/api/meta/technologies');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'react' })]));
  });

  it('retorna 404 padronizado', async () => {
    const res = await request(app).get('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('valida query de vagas com Zod', async () => {
    const res = await request(app).get('/api/jobs?pageSize=999&technologies=cobol-quantico');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('valida cadastro', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'x', password: '123' });
    expect(res.status).toBe(422);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('exige autenticação em rotas privadas', async () => {
    expect((await request(app).get('/api/favorites')).status).toBe(401);
    expect((await request(app).get('/api/alerts')).status).toBe(401);
  });

  it('rejeita token inválido', async () => {
    const res = await request(app).get('/api/favorites').set('Authorization', 'Bearer abc');
    expect(res.status).toBe(401);
  });

  it('bloqueia usuários comuns no painel administrativo', async () => {
    const token = signAccessToken({ id: 'u1', role: 'USER', email: 'u@x.com' });
    const res = await request(app).get('/api/admin/summary').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('exige cabeçalho anti-CSRF no refresh', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(400);
  });

  it('envia cabeçalhos de segurança', async () => {
    const res = await request(app).get('/api/meta/states');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
