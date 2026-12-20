import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Radar, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClass } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/toast';
import { useAlerts, useTechnologies, useTechnologyMap } from '@/hooks/queries';
import { ApiError, api } from '@/lib/api';
import { SENIORITY_LABEL, TARGET_SENIORITIES, WORK_MODES, WORK_MODE_LABEL } from '@/lib/labels';
import type { Alert, Seniority, WorkMode } from '@/lib/types';

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function AlertsTab() {
  const { data, isLoading, isError, refetch } = useAlerts();
  const [creating, setCreating] = useState(false);
  const qc = useQueryClient();
  const toast = useToast();
  const techMap = useTechnologyMap();

  const patch = async (id: string, body: Partial<Alert>) => {
    await api(`/alerts/${id}`, { method: 'PATCH', body });
    qc.invalidateQueries({ queryKey: ['alerts'] });
  };
  const remove = async (id: string) => {
    await api(`/alerts/${id}`, { method: 'DELETE' });
    qc.invalidateQueries({ queryKey: ['alerts'] });
    toast('Alerta removido');
  };

  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (isLoading) return <Skeleton className="h-48 w-full rounded-2xl" />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <p className="muted text-sm">Receba notificações quando surgirem vagas que combinam com você.</p>
        {!creating && (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Novo alerta
          </Button>
        )}
      </div>
      <AnimatePresence>{creating && <AlertForm onClose={() => setCreating(false)} />}</AnimatePresence>
      {!data?.length && !creating ? (
        <EmptyState icon={Radar} title="Nenhum alerta ainda" description="Crie um alerta com as tecnologias e o tipo de vaga que você procura." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data?.map((alert) => (
            <li key={alert.id} className="surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{alert.name}</h3>
                  <p className="muted text-xs">{alert._count?.notifications ?? 0} vagas encontradas até agora</p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={alert.active}
                    onChange={(e) => patch(alert.id, { active: e.target.checked })}
                    aria-label={alert.active ? 'Pausar alerta' : 'Ativar alerta'}
                  />
                  <span className="h-5 w-9 rounded-full bg-ink-300 transition-colors peer-checked:bg-volt-500 peer-focus-visible:ring-2 peer-focus-visible:ring-volt-500 dark:bg-ink-700" />
                  <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {alert.query && <Badge>“{alert.query}”</Badge>}
                {alert.seniorities.map((s) => <Badge key={s} tone="volt">{SENIORITY_LABEL[s]}</Badge>)}
                {alert.technologies.map((t) => <Badge key={t}>{techMap.get(t) ?? t}</Badge>)}
                {alert.workModes.map((m) => <Badge key={m}>{WORK_MODE_LABEL[m]}</Badge>)}
                {alert.location && <Badge>{alert.location}</Badge>}
                {alert.noExperienceOnly && <Badge tone="violet">Sem experiência</Badge>}
              </div>
              <button onClick={() => remove(alert.id)} className={buttonClass('ghost', 'sm', 'muted mt-3 -ml-2 hover:text-red-500')}>
                <Trash2 className="h-3.5 w-3.5" /> Excluir
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AlertForm({ onClose }: { onClose: () => void }) {
  const { data: technologies } = useTechnologies();
  const qc = useQueryClient();
  const toast = useToast();
  const [techs, setTechs] = useState<string[]>([]);
  const [seniorities, setSeniorities] = useState<Seniority[]>([]);
  const [modes, setModes] = useState<WorkMode[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    if (name.length < 2) return setError('Dê um nome ao alerta');
    setLoading(true);
    try {
      await api('/alerts', {
        method: 'POST',
        body: {
          name,
          query: String(form.get('query') ?? '').trim() || null,
          location: String(form.get('location') ?? '').trim() || null,
          noExperienceOnly: form.get('noExperienceOnly') === 'on',
          technologies: techs,
          seniorities,
          workModes: modes,
        },
      });
      qc.invalidateQueries({ queryKey: ['alerts'] });
      toast('Alerta criado');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao criar alerta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      onSubmit={submit}
      className="surface overflow-hidden"
    >
      <div className="space-y-5 p-6">
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="grid gap-4 md:grid-cols-3">
          <Input label="Nome do alerta" name="name" placeholder="Ex.: Estágio front-end" />
          <Input label="Palavras-chave (opcional)" name="query" placeholder="Ex.: dados" />
          <Input label="Local (opcional)" name="location" placeholder="Ex.: Recife ou remoto" />
        </div>
        <ChipGroup label="Senioridade">
          {TARGET_SENIORITIES.map((s) => (
            <Chip key={s} active={seniorities.includes(s)} onClick={() => setSeniorities(toggle(seniorities, s))}>{SENIORITY_LABEL[s]}</Chip>
          ))}
        </ChipGroup>
        <ChipGroup label="Modalidade">
          {WORK_MODES.map((m) => (
            <Chip key={m} active={modes.includes(m)} onClick={() => setModes(toggle(modes, m))}>{WORK_MODE_LABEL[m]}</Chip>
          ))}
        </ChipGroup>
        <ChipGroup label="Tecnologias">
          {technologies?.map((t) => (
            <Chip key={t.slug} active={techs.includes(t.slug)} onClick={() => setTechs(toggle(techs, t.slug))}>{t.label}</Chip>
          ))}
        </ChipGroup>
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" name="noExperienceOnly" className="h-4 w-4 accent-violet-500" /> Apenas vagas sem exigência de experiência
        </label>
      </div>
      <div className="flex justify-end gap-2 border-t hairline bg-[rgb(var(--bg-subtle))] px-6 py-4">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" loading={loading}>Criar alerta</Button>
      </div>
    </motion.form>
  );
}

function ChipGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
