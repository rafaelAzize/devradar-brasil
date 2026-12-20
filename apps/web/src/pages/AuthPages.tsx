import { motion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { RadarMark } from '@/components/ui/Logo';
import { useAuth } from '@/context/auth';
import { ApiError } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome'),
  email: z.string().email('E-mail inválido'),
  password: z
    .string()
    .min(8, 'Mínimo de 8 caracteres')
    .regex(/[A-Za-z]/, 'Inclua letras')
    .regex(/[0-9]/, 'Inclua números'),
});

type Errors = Record<string, string | undefined>;

function zodErrors(error: z.ZodError): Errors {
  return Object.fromEntries(error.issues.map((i) => [i.path.join('.'), i.message]));
}

/** Aceita apenas caminhos internos como destino pós-login (evita open redirect). */
function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/painel';
}

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="container grid min-h-[calc(100vh-4rem)] place-items-center py-12">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <RadarMark animated className="mx-auto mb-5 h-11 w-11" />
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="muted mt-1.5 text-sm">{subtitle}</p>
        </div>
        {children}
        <p className="muted mt-6 text-center text-sm">{footer}</p>
      </motion.div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = loginSchema.safeParse(data);
    if (!parsed.success) return setErrors(zodErrors(parsed.error));
    setErrors({});
    setFormError('');
    setLoading(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      navigate(safeNext(params.get('next')), { replace: true });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Não foi possível entrar agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Bem-vindo de volta"
      subtitle="Entre para salvar vagas, criar alertas e acompanhar candidaturas."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to={`/cadastro${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`} className="font-medium text-volt-500 hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="surface space-y-4 p-6">
        {formError && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
            {formError}
          </p>
        )}
        <Input label="E-mail" name="email" type="email" autoComplete="email" error={errors.email} />
        <Input label="Senha" name="password" type="password" autoComplete="current-password" error={errors.password} />
        <Button type="submit" className="w-full" loading={loading}>
          Entrar
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) return setErrors(zodErrors(parsed.error));
    setErrors({});
    setFormError('');
    setLoading(true);
    try {
      await register(parsed.data.name, parsed.data.email, parsed.data.password);
      navigate(safeNext(params.get('next')), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.path, d.message])));
      }
      setFormError(err instanceof ApiError ? err.message : 'Não foi possível criar a conta agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Crie sua conta"
      subtitle="Gratuita e sem spam. Seus dados não são compartilhados."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="font-medium text-volt-500 hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="surface space-y-4 p-6">
        {formError && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
            {formError}
          </p>
        )}
        <Input label="Nome" name="name" autoComplete="name" error={errors.name} />
        <Input label="E-mail" name="email" type="email" autoComplete="email" error={errors.email} />
        <Input
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="Mínimo de 8 caracteres, com letras e números"
          error={errors.password}
        />
        <Button type="submit" className="w-full" loading={loading}>
          Criar conta
        </Button>
      </form>
    </AuthShell>
  );
}
