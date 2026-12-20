import { ClipboardList, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CompanyAvatar } from '@/components/jobs/JobCard';
import { buttonClass } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/context/toast';
import { useApplications, useDeleteApplication, useUpdateApplication } from '@/hooks/queries';
import { timeAgo } from '@/lib/format';
import { APPLICATION_STATUS_LABEL } from '@/lib/labels';
import type { ApplicationStatus } from '@/lib/types';

const ORDER: ApplicationStatus[] = ['SAVED', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'];

export function ApplicationsTab() {
  const { data, isLoading, isError, refetch } = useApplications();
  const update = useUpdateApplication();
  const remove = useDeleteApplication();
  const toast = useToast();

  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (isLoading) return <Skeleton className="h-60 w-full rounded-2xl" />;
  if (!data?.length)
    return (
      <EmptyState
        icon={ClipboardList}
        title="Nenhuma candidatura acompanhada"
        description="Na página de uma vaga, clique em “Já me candidatei” para acompanhar o processo aqui."
        action={<Link to="/vagas" className={buttonClass('primary')}>Encontrar vagas</Link>}
      />
    );

  const counts = ORDER.map((s) => [s, data.filter((a) => a.status === s).length] as const).filter(([, n]) => n > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 text-sm">
        {counts.map(([s, n]) => (
          <span key={s} className="rounded-lg border hairline px-3 py-1.5">
            {APPLICATION_STATUS_LABEL[s]} <span className="ml-1 font-semibold tabular-nums">{n}</span>
          </span>
        ))}
      </div>
      <ul className="surface divide-y divide-[rgb(var(--border))]">
        {data.map((app) => (
          <li key={app.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <CompanyAvatar name={app.job.company} size={38} />
              <div className="min-w-0">
                <Link to={`/vagas/${app.job.slug}`} className="block truncate font-medium hover:text-volt-500">
                  {app.job.title}
                </Link>
                <p className="muted truncate text-xs">
                  {app.job.company} · atualizado {timeAgo(app.updatedAt)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor={`status-${app.id}`}>
                Status da candidatura
              </label>
              <select
                id={`status-${app.id}`}
                value={app.status}
                onChange={(e) =>
                  update.mutate(
                    { id: app.id, status: e.target.value as ApplicationStatus },
                    { onSuccess: () => toast('Status atualizado') },
                  )
                }
                className="h-9 rounded-lg border hairline bg-[rgb(var(--bg))] px-2 text-sm"
              >
                {ORDER.map((s) => (
                  <option key={s} value={s}>
                    {APPLICATION_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <button
                onClick={() => remove.mutate(app.id, { onSuccess: () => toast('Removida do acompanhamento') })}
                className={buttonClass('ghost', 'icon', 'muted hover:text-red-500')}
                aria-label={`Parar de acompanhar ${app.job.title}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
