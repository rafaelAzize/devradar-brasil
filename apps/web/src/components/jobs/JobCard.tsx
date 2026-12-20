import { motion } from 'framer-motion';
import { Clock, MapPin, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/States';
import { useTechnologyMap } from '@/hooks/queries';
import { jobLocation, timeAgo } from '@/lib/format';
import { SENIORITY_LABEL, WORK_MODE_LABEL } from '@/lib/labels';
import type { Job } from '@/lib/types';
import { FavoriteButton } from './FavoriteButton';

export function CompanyAvatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  // Cor determinística a partir do nome, dentro da paleta
  const hue = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 2 === 0 ? 'from-volt-500 to-volt-700' : 'from-violet-500 to-violet-700';
  return (
    <div
      className={`grid shrink-0 place-items-center bg-gradient-to-br ${hue} font-display font-semibold text-white`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34), borderRadius: size < 32 ? 999 : 12 }}
      aria-hidden
    >
      {initials || '?'}
    </div>
  );
}

export function JobCard({ job, index = 0 }: { job: Job; index?: number }) {
  const techs = useTechnologyMap();
  const isNew = Date.now() - new Date(job.publishedAt).getTime() < 2 * 86_400_000;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 8) * 0.03, ease: [0.22, 1, 0.36, 1] }}
      className="group surface relative p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-volt-500/40 hover:shadow-card"
    >
      <div className="flex gap-4">
        <CompanyAvatar name={job.company} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="muted truncate text-sm">{job.company}</p>
              <h3 className="mt-0.5 font-display text-[17px] font-semibold leading-snug">
                <Link to={`/vagas/${job.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus:outline-none">
                  {job.title}
                </Link>
              </h3>
            </div>
            <FavoriteButton jobId={job.id} active={job.isFavorite} className="relative z-10 -mr-2 -mt-1" />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Badge tone="volt">{SENIORITY_LABEL[job.seniority]}</Badge>
            <Badge>{WORK_MODE_LABEL[job.workMode]}</Badge>
            {job.noExperience && (
              <Badge tone="violet">
                <Sparkles className="h-3 w-3" aria-hidden /> Sem experiência
              </Badge>
            )}
            {isNew && <Badge tone="success">Nova</Badge>}
          </div>

          {job.technologies.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px]" aria-label="Tecnologias">
              {job.technologies.slice(0, 5).map((t) => (
                <li key={t} className="muted font-mono text-[12px]">
                  {techs.get(t) ?? t}
                </li>
              ))}
              {job.technologies.length > 5 && <li className="muted text-[12px]">+{job.technologies.length - 5}</li>}
            </ul>
          )}

          <div className="muted mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t hairline pt-3 text-xs">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden /> {jobLocation(job)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              <time dateTime={job.publishedAt}>{timeAgo(job.publishedAt)}</time>
            </span>
            <span className="ml-auto truncate">via {job.origin.name}</span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function JobCardSkeleton() {
  return (
    <div className="surface p-5">
      <div className="flex gap-4">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-5 w-3/4" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    </div>
  );
}
