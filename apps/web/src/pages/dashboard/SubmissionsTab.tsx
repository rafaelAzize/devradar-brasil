import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { buttonClass } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { JobStatus } from '@/lib/types';

const STATUS: Record<JobStatus, { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' | 'volt' }> = {
  PENDING: { label: 'Em moderação', tone: 'warning' },
  APPROVED: { label: 'Publicada', tone: 'success' },
  REJECTED: { label: 'Recusada', tone: 'danger' },
  EXPIRED: { label: 'Encerrada', tone: 'neutral' },
  DUPLICATE: { label: 'Duplicada', tone: 'neutral' },
};

type Submission = { id: string; slug: string; title: string; company: string; status: JobStatus; reviewNote: string | null; createdAt: string };

export function SubmissionsTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['submissions'],
    queryFn: () => api<{ data: Submission[] }>('/jobs/mine/submissions').then((r) => r.data),
  });
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (!data?.length)
    return (
      <EmptyState
        icon={Send}
        title="Você ainda não indicou vagas"
        description="Conhece uma oportunidade para iniciantes? Compartilhe com a comunidade."
        action={<Link to="/enviar-vaga" className={buttonClass('primary')}>Indicar vaga</Link>}
      />
    );
  return (
    <ul className="surface divide-y divide-[rgb(var(--border))]">
      {data.map((s) => (
        <li key={s.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {s.status === 'APPROVED' ? (
              <Link to={`/vagas/${s.slug}`} className="font-medium hover:text-volt-500">{s.title}</Link>
            ) : (
              <p className="font-medium">{s.title}</p>
            )}
            <p className="muted text-xs">
              {s.company} · enviada em {formatDate(s.createdAt)}
              {s.reviewNote && ` · Nota da moderação: ${s.reviewNote}`}
            </p>
          </div>
          <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge>
        </li>
      ))}
    </ul>
  );
}
