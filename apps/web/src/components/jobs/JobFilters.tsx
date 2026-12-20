import { Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Chip } from '@/components/ui/Chip';
import { inputClass } from '@/components/ui/Field';
import { useTechnologies } from '@/hooks/queries';
import type { JobFilters as Filters } from '@/hooks/queries';
import { cn } from '@/lib/cn';
import { SENIORITY_LABEL, TARGET_SENIORITIES, UFS, WORK_MODES, WORK_MODE_LABEL } from '@/lib/labels';

const toggle = (list: string[] = [], value: string) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function countActiveFilters(f: Filters) {
  return (f.technologies?.length ?? 0) + (f.seniority?.length ?? 0) + (f.workMode?.length ?? 0) + (f.state ? 1 : 0) + (f.noExperience ? 1 : 0);
}

export function JobFilters({ value, onChange }: { value: Filters; onChange: (next: Filters) => void }) {
  const { data: technologies } = useTechnologies();
  const [techQuery, setTechQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const visibleTechs = useMemo(() => {
    const list = (technologies ?? []).filter((t) => t.label.toLowerCase().includes(techQuery.toLowerCase()));
    const selected = list.filter((t) => value.technologies?.includes(t.slug));
    const rest = list.filter((t) => !value.technologies?.includes(t.slug));
    return showAll || techQuery ? [...selected, ...rest] : [...selected, ...rest].slice(0, Math.max(14, selected.length));
  }, [technologies, techQuery, showAll, value.technologies]);

  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch, page: 1 });
  const active = countActiveFilters(value);

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filtros</h2>
        {active > 0 && (
          <button
            onClick={() => onChange({ q: value.q, sort: value.sort, page: 1 })}
            className="muted inline-flex items-center gap-1 text-xs hover:text-[rgb(var(--fg))]"
          >
            <X className="h-3 w-3" /> Limpar ({active})
          </button>
        )}
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border hairline p-3.5 transition-colors has-[:checked]:border-violet-500/50 has-[:checked]:bg-violet-500/5">
        <input
          type="checkbox"
          checked={Boolean(value.noExperience)}
          onChange={(e) => set({ noExperience: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-violet-500"
        />
        <span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <Sparkles className="h-3.5 w-3.5 text-violet-500" aria-hidden /> Sem experiência exigida
          </span>
          <span className="muted mt-0.5 block text-xs">Estágios e vagas que aceitam primeiro emprego</span>
        </span>
      </label>

      <fieldset>
        <legend className="mb-2.5 text-xs font-medium uppercase tracking-wider text-[rgb(var(--fg-muted))]">Senioridade</legend>
        <div className="flex flex-wrap gap-2">
          {TARGET_SENIORITIES.map((s) => (
            <Chip key={s} active={value.seniority?.includes(s)} onClick={() => set({ seniority: toggle(value.seniority, s) })}>
              {SENIORITY_LABEL[s]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2.5 text-xs font-medium uppercase tracking-wider text-[rgb(var(--fg-muted))]">Modalidade</legend>
        <div className="flex flex-wrap gap-2">
          {WORK_MODES.map((m) => (
            <Chip key={m} active={value.workMode?.includes(m)} onClick={() => set({ workMode: toggle(value.workMode, m) })}>
              {WORK_MODE_LABEL[m]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="uf" className="mb-2.5 block text-xs font-medium uppercase tracking-wider text-[rgb(var(--fg-muted))]">
          Estado
        </label>
        <select id="uf" value={value.state ?? ''} onChange={(e) => set({ state: e.target.value || undefined })} className={inputClass}>
          <option value="">Todo o Brasil</option>
          {UFS.map((uf) => (
            <option key={uf} value={uf}>
              {uf}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="mb-2.5 text-xs font-medium uppercase tracking-wider text-[rgb(var(--fg-muted))]">Tecnologias</legend>
        <input
          type="search"
          value={techQuery}
          onChange={(e) => setTechQuery(e.target.value)}
          placeholder="Filtrar tecnologias…"
          aria-label="Filtrar lista de tecnologias"
          className={cn(inputClass, 'mb-3 py-2')}
        />
        <div className="flex flex-wrap gap-2">
          {visibleTechs.map((t) => (
            <Chip key={t.slug} active={value.technologies?.includes(t.slug)} onClick={() => set({ technologies: toggle(value.technologies, t.slug) })}>
              {t.label}
            </Chip>
          ))}
        </div>
        {!techQuery && (technologies?.length ?? 0) > 14 && (
          <button onClick={() => setShowAll((s) => !s)} className="mt-3 text-xs font-medium text-volt-500 hover:underline">
            {showAll ? 'Mostrar menos' : `Ver todas (${technologies?.length})`}
          </button>
        )}
      </fieldset>
    </div>
  );
}
