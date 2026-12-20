import { CheckCircle2, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Button, buttonClass } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/States';
import { useAuth } from '@/context/auth';
import { useTechnologies } from '@/hooks/queries';
import { ApiError, api } from '@/lib/api';
import { SENIORITY_LABEL, TARGET_SENIORITIES, WORK_MODES, WORK_MODE_LABEL } from '@/lib/labels';

const schema = z.object({
  title: z.string().trim().min(4, 'Informe o cargo'),
  company: z.string().trim().min(2, 'Informe a empresa'),
  location: z.string().trim().max(120).optional(),
  workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE', 'UNKNOWN']),
  seniority: z.enum(['INTERNSHIP', 'TRAINEE', 'JUNIOR']),
  applyUrl: z.string().trim().url('Informe o link oficial de candidatura').refine((u) => /^https?:\/\//.test(u), 'Use um link http(s)'),
  description: z.string().trim().min(40, 'Descreva a vaga com ao menos 40 caracteres'),
  noExperience: z.boolean(),
  technologies: z.array(z.string()).max(12, 'Selecione até 12 tecnologias'),
});

export function SubmitJobPage() {
  const { user } = useAuth();
  const { data: technologies } = useTechnologies();
  const [techs, setTechs] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ possibleDuplicate: boolean } | null>(null);

  if (!user) {
    return (
      <div className="container max-w-2xl py-12">
        <PageHeader eyebrow="Comunidade" title="Indique uma vaga" description="Para manter a qualidade e evitar spam, é preciso entrar para enviar uma vaga." />
        <div className="flex gap-3">
          <Link to="/entrar?next=/enviar-vaga" className={buttonClass('primary')}>
            Entrar
          </Link>
          <Link to="/cadastro?next=/enviar-vaga" className={buttonClass('outline')}>
            Criar conta
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="container max-w-xl py-20 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-500" />
        <h1 className="text-2xl font-semibold">Obrigado pela indicação!</h1>
        <p className="muted mt-2">
          A vaga entrou na fila de moderação e será publicada após revisão.
          {done.possibleDuplicate && ' Notamos uma vaga parecida já cadastrada — a equipe vai conferir.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={() => setDone(null)}>
            Indicar outra
          </Button>
          <Link to="/painel/indicacoes" className={buttonClass('primary')}>
            Acompanhar indicações
          </Link>
        </div>
      </div>
    );
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      ...Object.fromEntries(form),
      location: (form.get('location') as string) || undefined,
      noExperience: form.get('noExperience') === 'on',
      technologies: techs,
    });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
      return;
    }
    setErrors({});
    setFormError('');
    setLoading(true);
    try {
      const res = await api<{ data: { possibleDuplicate: boolean } }>('/jobs', { method: 'POST', body: parsed.data });
      setDone(res.data);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Não foi possível enviar agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-3xl py-10">
      <PageHeader
        eyebrow="Comunidade"
        title="Indique uma vaga"
        description="Compartilhe oportunidades reais de estágio, trainee ou júnior. Envie apenas vagas com link oficial de candidatura."
      />
      <form onSubmit={onSubmit} noValidate className="surface space-y-5 p-6 md:p-8">
        {formError && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">
            {formError}
          </p>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <Input label="Cargo" name="title" placeholder="Ex.: Estágio em Desenvolvimento Front-end" error={errors.title} />
          <Input label="Empresa" name="company" error={errors.company} />
          <Select label="Senioridade" name="seniority" defaultValue="JUNIOR" error={errors.seniority}>
            {TARGET_SENIORITIES.map((s) => (
              <option key={s} value={s}>
                {SENIORITY_LABEL[s]}
              </option>
            ))}
          </Select>
          <Select label="Modalidade" name="workMode" defaultValue="REMOTE">
            {[...WORK_MODES, 'UNKNOWN' as const].map((m) => (
              <option key={m} value={m}>
                {WORK_MODE_LABEL[m]}
              </option>
            ))}
          </Select>
          <Input label="Localização" name="location" placeholder="Ex.: São Paulo, SP" error={errors.location} />
          <Input label="Link oficial de candidatura" name="applyUrl" type="url" placeholder="https://" error={errors.applyUrl} />
        </div>
        <Textarea label="Descrição" name="description" placeholder="Responsabilidades, requisitos, benefícios…" error={errors.description} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Tecnologias</legend>
          <div className="flex flex-wrap gap-2">
            {technologies?.map((t) => (
              <Chip
                key={t.slug}
                active={techs.includes(t.slug)}
                onClick={() => setTechs((cur) => (cur.includes(t.slug) ? cur.filter((x) => x !== t.slug) : [...cur, t.slug]))}
              >
                {t.label}
              </Chip>
            ))}
          </div>
          {errors.technologies && <p className="mt-1 text-xs text-red-600">{errors.technologies}</p>}
        </fieldset>
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" name="noExperience" className="h-4 w-4 accent-violet-500" />
          A vaga não exige experiência prévia
        </label>
        <div className="flex justify-end border-t hairline pt-5">
          <Button type="submit" loading={loading}>
            <Send className="h-4 w-4" /> Enviar para moderação
          </Button>
        </div>
      </form>
    </div>
  );
}
