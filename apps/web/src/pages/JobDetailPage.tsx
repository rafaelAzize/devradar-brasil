import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Building2, CalendarDays, ClipboardCheck, ExternalLink, MapPin, Radio, Sparkles, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CompanyAvatar, JobCard } from '@/components/jobs/JobCard';
import { FavoriteButton } from '@/components/jobs/FavoriteButton';
import { ReportJob } from '@/components/jobs/ReportJob';
import { ShareMenu } from '@/components/jobs/ShareMenu';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClass } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useApplications, useJob, useTechnologyMap, useTrackApplication } from '@/hooks/queries';
import { ApiError } from '@/lib/api';
import { formatDate, formatSalary, jobLocation, safeHref, timeAgo } from '@/lib/format';
import { APPLICATION_STATUS_LABEL, SENIORITY_LABEL, WORK_MODE_LABEL } from '@/lib/labels';

const SITE = import.meta.env.VITE_SITE_URL ?? window.location.origin;

export function JobDetailPage() {
  const { slug } = useParams();
  const { data: job, isLoading, isError, error, refetch } = useJob(slug);
  const techs = useTechnologyMap();
  const { user } = useAuth();
  const apps = useApplications();
  const track = useTrackApplication();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (job) document.title = `${job.title} · ${job.company} — DevRadar Brasil`;
    return () => {
      document.title = 'DevRadar Brasil — Vagas de estágio, trainee e júnior em tecnologia';
    };
  }, [job]);

  if (isLoading) {
    return (
      <div className="container max-w-4xl space-y-4 py-12">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="mt-8 h-64 w-full" />
      </div>
    );
  }
  if (isError || !job) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="container max-w-2xl py-16">
        <ErrorState message={notFound ? 'Esta vaga não existe ou foi removida.' : undefined} onRetry={notFound ? undefined : () => refetch()} />
      </div>
    );
  }

  const application = apps.data?.find((a) => a.jobId === job.id);
  const applyHref = safeHref(job.applyUrl);
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  const expired = job.status === 'EXPIRED';

  const markApplied = () => {
    if (!user) return navigate(`/entrar?next=/vagas/${job.slug}`);
    track.mutate(
      { jobId: job.id, status: 'APPLIED' },
      { onSuccess: () => toast('Candidatura registrada no seu painel'), onError: () => toast('Não foi possível registrar', 'error') },
    );
  };

  return (
    <div className="container max-w-5xl py-10">
      <Link to="/vagas" className="muted mb-8 inline-flex items-center gap-1.5 text-sm hover:text-[rgb(var(--fg))]">
        <ArrowLeft className="h-4 w-4" /> Voltar para vagas
      </Link>

      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <article>
          <header className="flex gap-5">
            <CompanyAvatar name={job.company} size={56} />
            <div className="min-w-0">
              <p className="muted flex items-center gap-1.5">
                <Building2 className="h-4 w-4" aria-hidden /> {job.company}
              </p>
              <h1 className="mt-1 text-2xl font-semibold leading-tight md:text-[34px]">{job.title}</h1>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge tone="volt">{SENIORITY_LABEL[job.seniority]}</Badge>
                <Badge>{WORK_MODE_LABEL[job.workMode]}</Badge>
                {job.noExperience && (
                  <Badge tone="violet">
                    <Sparkles className="h-3 w-3" aria-hidden /> Não exige experiência
                  </Badge>
                )}
                {expired && <Badge tone="warning">Vaga encerrada</Badge>}
              </div>
            </div>
          </header>

          {job.technologies.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-sm font-semibold">Tecnologias</h2>
              <div className="flex flex-wrap gap-2">
                {job.technologies.map((t) => (
                  <Link
                    key={t}
                    to={`/vagas?technologies=${t}`}
                    className="rounded-lg border hairline px-2.5 py-1 font-mono text-xs transition-colors hover:border-volt-500/50 hover:text-volt-500"
                  >
                    {techs.get(t) ?? t}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">Sobre a vaga</h2>
            {/* Descrição é texto puro sanitizado no back-end; renderizado como texto (sem HTML) */}
            <div className="whitespace-pre-line break-words leading-relaxed text-[rgb(var(--fg))]/90">{job.description}</div>
          </section>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="surface space-y-4 p-5">
            {applyHref && !expired ? (
              <a href={applyHref} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass('primary', 'lg', 'w-full')}>
                Candidatar-se na página oficial <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <Button size="lg" className="w-full" disabled>
                Candidaturas encerradas
              </Button>
            )}
            <div className="flex gap-2">
              <ShareMenu url={`${SITE}/vagas/${job.slug}`} title={`${job.title} na ${job.company}`} />
              <FavoriteButton jobId={job.id} active={job.isFavorite} className="h-10 w-10 border hairline" />
            </div>
            {application ? (
              <Link to="/painel/candidaturas" className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
                <ClipboardCheck className="h-4 w-4" /> {APPLICATION_STATUS_LABEL[application.status]}
              </Link>
            ) : (
              <Button variant="ghost" size="sm" className="w-full" onClick={markApplied} loading={track.isPending}>
                <ClipboardCheck className="h-4 w-4" /> Já me candidatei
              </Button>
            )}
          </div>

          <dl className="surface divide-y divide-[rgb(var(--border))] text-sm">
            <Info icon={MapPin} label="Local" value={jobLocation(job)} />
            {salary && <Info icon={Wallet} label="Faixa salarial" value={salary} />}
            <Info icon={CalendarDays} label="Publicada em" value={`${formatDate(job.publishedAt)} · ${timeAgo(job.publishedAt)}`} />
            <div className="flex gap-3 p-4">
              <Radio className="muted mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <div className="min-w-0">
                <dt className="muted text-xs">Origem</dt>
                <dd className="mt-0.5 font-medium">
                  {job.origin.url ? (
                    <a href={safeHref(job.sourceUrl ?? job.origin.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-volt-500">
                      {job.origin.name} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    job.origin.name
                  )}
                </dd>
              </div>
            </div>
          </dl>
          {!expired && <ReportJob jobId={job.id} slug={job.slug} />}
          <p className="muted px-1 text-xs leading-relaxed">
            O DevRadar não intermedia processos seletivos. Candidate-se sempre pelo link oficial e nunca pague para participar de uma seleção.
          </p>
        </aside>
      </div>

      {job.related.length > 0 && (
        <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="mt-20">
          <h2 className="mb-5 text-xl font-semibold">Vagas parecidas</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {job.related.map((r, i) => (
              <JobCard key={r.id} job={r} index={i} />
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) {
  return (
    <div className="flex gap-3 p-4">
      <Icon className="muted mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>
        <dt className="muted text-xs">{label}</dt>
        <dd className="mt-0.5 font-medium">{value}</dd>
      </div>
    </div>
  );
}
