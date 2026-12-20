/**
 * Seed: cria apenas o administrador inicial.
 * Não criamos vagas fictícias — em desenvolvimento, rode `npm run sync` para importar vagas reais.
 */
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('ADMIN_EMAIL/ADMIN_PASSWORD não definidos; nenhum administrador criado.');
    return;
  }
  if (password.length < 10 && process.env.NODE_ENV === 'production') {
    throw new Error('Use uma senha de administrador com ao menos 10 caracteres em produção.');
  }
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name: process.env.ADMIN_NAME ?? 'Administrador',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash(password, 12),
    },
    update: { role: 'ADMIN' },
  });
  console.log(`Administrador pronto: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
