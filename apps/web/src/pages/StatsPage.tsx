import { BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { HorizontalBars, Timeline } from '@/components/charts/Bars';
import { EmptyState, ErrorState, PageHeader, Skeleton } from '@/components/ui/States';
import { useStats } from '@/hooks/queries';
import { formatNumber } from '@/lib/format';
import { SENIORITY_LABEL, WORK_MODE_LABEL } from '@/lib/labels';
import type { Seniority, WorkMode } from '@/lib/types';

export function StatsPage() {
  const { data, isLoading, isError, refetch } = useStats();
  const navigate = useNavigate();

  return (
    <div className="container py-10">
      <PageHeader
        eyebrow="Dados abertos"
        title="Estatísticas do mercado júnior"
        description="Um retrato das vagas ativas para iniciantes, atualizado a cada sincronização das fontes."
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-2xl" />
          ))}
        </div>
      ) : data.total === 0 ? (
        <EmptyState icon={BarChart3} title="Sem dados ainda" description="As estatísticas aparecem após a primeira sincronização de vagas." />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Tile label="Vagas ativas" value={data.total} />
            <Tile label="Novas em 7 dias" value={data.lastWeek} />
            <Tile label="Sem experiência" value={data.noExperience} hint={`${Math.round((data.noExperience / data.total) * 100)}% do total`} />
            <Tile label="Fontes ativas" value={data.sources} />
          </div>

          <Card title="Publicações nos últimos 30 dias">
            <Timeline points={data.timeline} />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Tecnologias mais pedidas" subtitle="Clique para ver as vagas">
              <HorizontalBars
                label="Vagas por tecnologia"
                items={data.technologies.map((t) => ({ key: t.slug, label: t.label, value: t.count }))}
                onSelect={(slug) => navigate(`/vagas?technologies=${slug}`)}
              />
            </Card>
            <div className="space-y-4">
              <Card title="Por senioridade">
                <HorizontalBars
                  label="Vagas por senioridade"
                  items={(Object.entries(data.bySeniority) as Array<[Seniority, number]>)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, v]) => ({ key: k, label: SENIORITY_LABEL[k], value: v }))}
                  onSelect={(k) => navigate(`/vagas?seniority=${k}`)}
                />
              </Card>
              <Card title="Por modalidade">
                <HorizontalBars
                  label="Vagas por modalidade"
                  items={(Object.entries(data.byWorkMode) as Array<[WorkMode, number]>)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, v]) => ({ key: k, label: WORK_MODE_LABEL[k], value: v }))}
                  onSelect={(k) => k !== 'UNKNOWN' && navigate(`/vagas?workMode=${k}`)}
                />
              </Card>
            </div>
          </div>

          {data.byState.length > 0 && (
            <Card title="Estados com mais vagas presenciais e híbridas">
              <HorizontalBars
                label="Vagas por estado"
                items={data.byState.map((s) => ({ key: s.state, label: s.state, value: s.count }))}
                onSelect={(uf) => navigate(`/vagas?state=${uf}`)}
              />
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="surface p-5">
      <p className="muted text-sm">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{formatNumber(value)}</p>
      {hint && <p className="muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="surface p-6">
      <div className="mb-5">
        <h2 className="font-semibold">{title}</h2>
        {subtitle && <p className="muted text-xs">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}
