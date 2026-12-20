import { motion } from 'framer-motion';
import { ArrowRight, BellRing, Database, GitPullRequest, Radar, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { HorizontalBars } from '@/components/charts/Bars';
import { CompanyAvatar, JobCard, JobCardSkeleton } from '@/components/jobs/JobCard';
import { SearchBar } from '@/components/jobs/SearchBar';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { buttonClass } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useJobs, useStats } from '@/hooks/queries';
import { formatNumber } from '@/lib/format';

const QUICK = [
  { label: 'Estágio', to: '/vagas?seniority=INTERNSHIP' },
  { label: 'Trainee', to: '/vagas?seniority=TRAINEE' },
  { label: 'Júnior', to: '/vagas?seniority=JUNIOR' },
  { label: 'Remoto', to: '/vagas?workMode=REMOTE' },
  { label: 'Sem experiência', to: '/vagas?noExperience=true' },
];

export function HomePage() {
  const navigate = useNavigate();
  const stats = useStats();
  const latest = useJobs({ pageSize: 6 });

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden />
        <RadarBackdrop />
        <div className="container relative pb-20 pt-16 md:pb-28 md:pt-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <Link
              to="/vagas?noExperience=true"
              className="mb-6 inline-flex items-center gap-2 rounded-full border hairline bg-[rgb(var(--bg))]/80 px-3 py-1 text-xs font-medium backdrop-blur transition-colors hover:border-violet-500/50"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping2 rounded-full bg-violet-500" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-500" />
              </span>
              {stats.data ? `${formatNumber(stats.data.noExperience)} vagas sem exigência de experiência` : 'Vagas atualizadas automaticamente'}
              <ArrowRight className="h-3 w-3" />
            </Link>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] sm:text-5xl md:text-[64px]">
              Sua primeira vaga em tech,{' '}
              <span className="relative whitespace-nowrap text-volt-500">
                no radar
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 8" fill="none" aria-hidden>
                  <motion.path
                    d="M2 6 C 50 2, 150 2, 198 6"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="200"
                    initial={{ strokeDashoffset: 200 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 0.9, delay: 0.4 }}
                  />
                </svg>
              </span>
              .
            </h1>
            <p className="muted mx-auto mt-6 max-w-xl text-balance text-lg">
              Estágio, trainee e júnior de fontes oficiais e da comunidade, reunidas num só lugar. Sem cadastro para buscar.
            </p>
            <div className="mx-auto mt-9 max-w-2xl">
              <SearchBar size="lg" onSearch={(q) => navigate(q ? `/vagas?q=${encodeURIComponent(q)}` : '/vagas')} />
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {QUICK.map((q) => (
                  <Link
                    key={q.label}
                    to={q.to}
                    className="muted rounded-full border hairline bg-[rgb(var(--bg))] px-3 py-1 text-[13px] transition-colors hover:border-volt-500/50 hover:text-[rgb(var(--fg))]"
                  >
                    {q.label}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Números */}
      <section className="container" aria-label="Números do radar">
        <div className="surface grid grid-cols-2 divide-[rgb(var(--border))] md:grid-cols-4 md:divide-x">
          {[
            ['Vagas ativas', stats.data?.total],
            ['Novas nesta semana', stats.data?.lastWeek],
            ['Sem experiência', stats.data?.noExperience],
            ['Fontes monitoradas', stats.data?.sources],
          ].map(([label, value]) => (
            <div key={label as string} className="p-6">
              <p className="muted text-sm">{label}</p>
              {stats.isLoading ? (
                <Skeleton className="mt-2 h-9 w-20" />
              ) : (
                <AnimatedNumber value={Number(value ?? 0)} className="mt-1 block font-display text-3xl font-semibold tabular-nums" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Empresas contratando */}
      {stats.data && stats.data.companies.length > 0 && (
        <section className="container mt-10" aria-labelledby="empresas">
          <p id="empresas" className="muted mb-3 text-center text-xs font-medium uppercase tracking-[0.14em]">
            Contratando iniciantes agora
          </p>
          <ul className="flex flex-wrap justify-center gap-2">
            {stats.data.companies.map((c, i) => (
              <motion.li
                key={c.name}
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04, duration: 0.35 }}
              >
                <Link
                  to={`/vagas?q=${encodeURIComponent(c.name)}`}
                  className="group inline-flex items-center gap-2 rounded-full border hairline bg-[rgb(var(--bg))] py-1 pl-1 pr-3 text-sm transition-all hover:-translate-y-0.5 hover:border-volt-500/50 hover:shadow-card"
                >
                  <CompanyAvatar name={c.name} size={26} />
                  <span className="font-medium">{c.name}</span>
                  <span className="muted tabular-nums text-xs">{c.count}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </section>
      )}

      {/* Últimas vagas */}
      <section className="container mt-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Acabaram de chegar</p>
            <h2 className="text-2xl font-semibold md:text-3xl">Oportunidades recentes</h2>
          </div>
          <Link to="/vagas" className={buttonClass('ghost', 'sm')}>
            Ver todas <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {latest.isError ? (
          <ErrorState onRetry={() => latest.refetch()} />
        ) : latest.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <JobCardSkeleton key={i} />)}</div>
        ) : latest.data?.data.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {latest.data.data.map((job, i) => (
              <JobCard key={job.id} job={job} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Radar}
            title="O radar ainda está varrendo"
            description="Nenhuma vaga sincronizada até agora. Assim que as fontes forem lidas, elas aparecem aqui."
          />
        )}
      </section>

      {/* Tecnologias */}
      {stats.data && stats.data.technologies.length > 0 && (
        <section className="container mt-20 grid gap-10 md:grid-cols-[1fr_1.3fr] md:items-center">
          <div>
            <p className="eyebrow mb-2">Mercado em tempo real</p>
            <h2 className="text-2xl font-semibold md:text-3xl">O que as empresas estão pedindo</h2>
            <p className="muted mt-3">
              Tecnologias mais citadas nas vagas ativas para iniciantes. Clique para ver as vagas de cada uma.
            </p>
            <Link to="/estatisticas" className={buttonClass('outline', 'md', 'mt-6')}>
              Ver estatísticas completas
            </Link>
          </div>
          <div className="surface p-6">
            <HorizontalBars
              label="Tecnologias mais pedidas"
              items={stats.data.technologies.slice(0, 8).map((t) => ({ key: t.slug, label: t.label, value: t.count }))}
              onSelect={(slug) => navigate(`/vagas?technologies=${slug}`)}
            />
          </div>
        </section>
      )}

      {/* Como funciona */}
      <section className="container mt-24">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="eyebrow mb-2">Como funciona</p>
          <h2 className="text-2xl font-semibold md:text-3xl">Feito para quem está começando</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Database, title: 'Fontes autorizadas', text: 'APIs públicas e repositórios da comunidade, sincronizados periodicamente e sempre com link para a fonte.' },
            { icon: Sparkles, title: 'Classificação automática', text: 'Identificamos senioridade, tecnologias, modalidade e vagas que não exigem experiência.' },
            { icon: ShieldCheck, title: 'Curadoria e limpeza', text: 'Duplicadas são agrupadas, expiradas saem do ar e indicações da comunidade passam por moderação.' },
            { icon: BellRing, title: 'Alertas personalizados', text: 'Crie alertas por tecnologia, local ou modalidade e seja avisado quando surgir algo novo.' },
            { icon: GitPullRequest, title: 'Open source', text: 'Código aberto sob licença MIT. Contribua com conectores, melhorias e novas ideias.' },
            { icon: Radar, title: 'Acompanhe candidaturas', text: 'Salve favoritos e acompanhe cada processo seletivo, do envio à proposta.' },
          ].map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.4, delay: (i % 3) * 0.06 }}
              className="surface p-6"
            >
              <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-volt-500/10 text-volt-500">
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="muted mt-1.5 text-sm leading-relaxed">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container mt-24">
        <div className="relative overflow-hidden rounded-3xl bg-ink-950 px-8 py-14 text-white md:px-14">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-volt-500/30" aria-hidden />
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-violet-500/40" aria-hidden />
          <div className="relative max-w-xl">
            <h2 className="text-3xl font-semibold">Viu uma vaga boa por aí?</h2>
            <p className="mt-3 text-ink-300">
              Indique para a comunidade. Toda vaga enviada é revisada antes de ser publicada, com link oficial de candidatura.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/enviar-vaga" className={buttonClass('primary', 'lg')}>
                Indicar uma vaga
              </Link>
              <Link to="/cadastro" className={buttonClass('ghost', 'lg', 'text-white hover:bg-white/10')}>
                Criar alerta gratuito
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function RadarBackdrop() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 opacity-60 dark:opacity-80" aria-hidden>
      {[1, 0.72, 0.44].map((s) => (
        <div key={s} className="absolute inset-0 m-auto rounded-full border border-volt-500/10" style={{ width: `${s * 100}%`, height: `${s * 100}%` }} />
      ))}
      <div
        className="absolute inset-0 animate-sweep rounded-full"
        style={{ background: 'conic-gradient(from 0deg, rgb(47 91 255 / 0.10), transparent 18%)', animationDuration: '9s' }}
      />
    </div>
  );
}
