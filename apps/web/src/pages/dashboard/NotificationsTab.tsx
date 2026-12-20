import { useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useNotifications } from '@/hooks/queries';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/format';

export function NotificationsTab() {
  const { data, isLoading, isError, refetch } = useNotifications();
  const qc = useQueryClient();
  const readAll = async () => {
    await api('/notifications/read-all', { method: 'POST' });
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (isLoading) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (!data?.data.length)
    return <EmptyState icon={Bell} title="Nada novo por enquanto" description="Quando um alerta encontrar uma vaga, ela aparece aqui." />;

  return (
    <div className="space-y-4">
      {data.meta.unread > 0 && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={readAll}>
            <CheckCheck className="h-4 w-4" /> Marcar todas como lidas
          </Button>
        </div>
      )}
      <ul className="surface divide-y divide-[rgb(var(--border))]">
        {data.data.map((n) => (
          <li key={n.id} className={cn('flex items-start gap-3 p-4', !n.readAt && 'bg-volt-500/[0.04]')}>
            <span className={cn('mt-2 h-2 w-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-violet-500')} aria-hidden />
            <div className="min-w-0 flex-1">
              <Link to={`/vagas/${n.job.slug}`} className="font-medium hover:text-volt-500">
                {n.job.title} <span className="muted font-normal">· {n.job.company}</span>
              </Link>
              <p className="muted text-xs">
                {n.alert ? `Alerta “${n.alert.name}”` : 'Alerta'} · {timeAgo(n.createdAt)}
                {!n.readAt && <span className="sr-only"> (não lida)</span>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
