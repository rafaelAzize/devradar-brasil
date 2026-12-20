import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal, Wand2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { JobCard, JobCardSkeleton } from '@/components/jobs/JobCard';
import { JobFilters, countActiveFilters } from '@/components/jobs/JobFilters';
import { SearchBar } from '@/components/jobs/SearchBar';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useJobs, useTechnologyMap, type JobFilters as Filters } from '@/hooks/queries';
import { formatNumber } from '@/lib/format';
import { SENIORITY_LABEL, WORK_MODE_LABEL } from '@/lib/labels';
import type { SmartQuery } from '@/lib/types';

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : undefined);

function useFilterParams(): [Filters, (f: Filters) => void] {
  const [params, setParams] = useSearchParams();
  const filters = useMemo<Filters>(
    () => ({
      q: params.get('q') ?? undefined,
      technologies: list(params.get('technologies')),
      seniority: list(params.get('seniority')),
      workMode: list(params.get('workMode')),
      state: params.get('state') ?? undefined,
      noExperience: params.get('noExperience') === 'true',
      sort: (params.get('sort') as Filters['sort']) ?? 'recent',
      page: Number(params.get('page') ?? 1) || 1,
    }),
    [params],
  );
  const update = (f: Filters) => {
    const next = new URLSearchParams();
    if (f.q) next.set('q', f.q);
    if (f.technologies?.length) next.set('technologies', f.technologies.join(','));
    if (f.seniority?.length) next.set('seniority', f.seniority.join(','));
    if (f.workMode?.length) next.set('workMode', f.workMode.join(','));
    if (f.state) next.set('state', f.state);
    if (f.noExperience) next.set('noExperience', 'true');
    if (f.sort && f.sort !== 'recent') next.set('sort', f.sort);
    if (f.page && f.page > 1) next.set('page', String(f.page));
    setParams(next, { replace: false });
  };
  return [filters, update];
}

export function JobsPage() {
  const [filters, setFilters] = useFilterParams();
  const [mobileFilters, setMobileFilters] = useState(false);
  const jobs = useJobs({ ...filters, pageSize: 20 });
  const meta = jobs.data?.meta;
  const active = countActiveFilters(filters);

  const goToPage = (page: number) => {
    setFilters({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="container py-10">
      <div className="mb-8 max-w-3xl">
        <p className="eyebrow mb-2">Explorar</p>
        <h1 className="text-3xl font-semibold md:text-4xl">Vagas para iniciantes</h1>
        <p className="muted mt-2">Escreva como você pensa — a busca entende tecnologia, senioridade, modalidade e estado.</p>
        <div className="mt-6">
          <SearchBar defaultValue={filters.q} onSearch={(q) => setFilters({ ...filters, q: q || undefined, page: 1 })} />
        </div>
        {meta?.interpreted && <Interpreted query={meta.interpreted} />}
      </div>

      <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block" aria-label="Filtros">
          <div className="sticky top-24">
            <JobFilters value={filters} onChange={setFilters} />
          </div>
        </aside>

        <section aria-live="polite" aria-busy={jobs.isFetching}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="muted text-sm">
              {meta ? (
                <>
                  <span className="font-medium text-[rgb(var(--fg))]">{formatNumber(meta.total)}</span> {meta.total === 1 ? 'vaga encontrada' : 'vagas encontradas'}
                </>
              ) : (
                'Buscando…'
              )}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileFilters(true)}>
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filtros{active ? ` (${active})` : ''}
              </Button>
              <label htmlFor="ordem" className="sr-only">
                Ordenar
              </label>
              <select
                id="ordem"
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value as Filters['sort'], page: 1 })}
                className="h-8 rounded-lg border hairline bg-[rgb(var(--bg))] px-2 text-[13px]"
              >
                <option value="recent">Mais recentes</option>
                <option value="oldest">Mais antigas</option>
              </select>
            </div>
          </div>

          {jobs.isError ? (
            <ErrorState message={(jobs.error as Error).message} onRetry={() => jobs.refetch()} />
          ) : jobs.isLoading ? (
            <div className="grid gap-3">{Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />)}</div>
          ) : jobs.data?.data.length ? (
            <div className={`grid gap-3 transition-opacity ${jobs.isPlaceholderData ? 'opacity-60' : ''}`}>
              {jobs.data.data.map((job, i) => (
                <JobCard key={job.id} job={job} index={i} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={SearchX}
              title="Nenhuma vaga por aqui"
              description="Tente remover alguns filtros ou buscar por termos mais amplos. Você também pode criar um alerta para ser avisado."
              action={
                <Button variant="outline" onClick={() => setFilters({ page: 1 })}>
                  Limpar busca e filtros
                </Button>
              }
            />
          )}

          {meta && meta.totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Paginação">
              <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => goToPage(meta.page - 1)}>
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Button>
              <span className="muted px-3 text-sm tabular-nums">
                {meta.page} de {meta.totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={meta.page >= meta.totalPages} onClick={() => goToPage(meta.page + 1)}>
                Próxima <ChevronRight className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </section>
      </div>

      <AnimatePresence>
        {mobileFilters && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-ink-950/40 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilters(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filtros"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-[rgb(var(--bg))] p-6 lg:hidden"
            >
              <div className="mb-4 flex justify-end">
                <button onClick={() => setMobileFilters(false)} aria-label="Fechar filtros" className="muted">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <JobFilters value={filters} onChange={setFilters} />
              <Button className="mt-6 w-full" onClick={() => setMobileFilters(false)}>
                Ver {meta ? formatNumber(meta.total) : ''} vagas
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Interpreted({ query }: { query: SmartQuery }) {
  const techs = useTechnologyMap();
  const parts = [
    ...query.seniorities.map((s) => SENIORITY_LABEL[s]),
    ...query.technologies.map((t) => techs.get(t) ?? t),
    ...query.workModes.map((m) => WORK_MODE_LABEL[m]),
    ...(query.state ? [query.state] : []),
    ...(query.noExperience ? ['Sem experiência'] : []),
    ...query.terms.map((t) => `“${t}”`),
  ];
  if (!parts.length) return null;
  return (
    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="muted mt-3 flex flex-wrap items-center gap-1.5 text-xs">
      <Wand2 className="h-3.5 w-3.5 text-violet-500" aria-hidden /> Entendemos:
      {parts.map((p) => (
        <span key={p} className="rounded-md bg-[rgb(var(--bg-subtle))] px-1.5 py-0.5 font-medium text-[rgb(var(--fg))]">
          {p}
        </span>
      ))}
    </motion.p>
  );
}
