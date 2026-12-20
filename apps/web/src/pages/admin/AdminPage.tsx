import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, RefreshCw, ShieldCheck, Timer, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, PageHeader, Skeleton } from '@/components/ui/States';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatDate, formatNumber, safeHref, timeAgo } from '@/lib/format';
import { SENIORITY_LABEL, WORK_MODE_LABEL } from '@/lib/labels';
import type { AdminQueue, Job, Role } from '@/lib/types';

type AdminJob = Job & {
  description: string;
  reviewNote: string | null;
  createdAt: string;
  submittedBy: { id: string; name: string; email: string } | null;
  duplicateOf: { id: string; slug: string; title: string; company: string } | null;
  reportCount: number;
  closedReason: string | null;
  reports: Array<{ reason: string; note: string | null; createdAt: string }>;
};
type Summary = {
  jobs: Partial<Record<AdminQueue, number>>;
  users: number;
  syncRunning: boolean;
  lastRuns: Array<{ id: string; status: string; startedAt: string; created: number; updated: number; skipped: number; fetched: number; error: string | null; source: { name: string } }>;
};
type Source = { id: string; name: string; url: string; enabled: boolean; lastSyncAt: string | null; _count: { jobs: number }; syncRuns: Array<{ status: string; error: string | null }> };

const QUEUES: Array<{ status: AdminQueue; label: string }> = [
  { status: 'PENDING', label: 'Pendentes' },
  { status: 'REPORTED', label: 'Reportadas' },
  { status: 'DUPLICATE', label: 'Duplicadas' },
  { status: 'APPROVED', label: 'Publicadas' },
  { status: 'EXPIRED', label: 'Expiradas' },
  { status: 'REJECTED', label: 'Recusadas' },
];

const REPORT_LABEL: Record<string, string> = {
  CLOSED: 'vaga encerrada',
  BROKEN_LINK: 'link quebrado',
  NOT_JUNIOR: 'não é para iniciantes',
  SCAM: 'possível golpe',
  OTHER: 'outro',
};
const CLOSED_LABEL: Record<string, string> = {
  STALE: 'sumiu da fonte',
  SOURCE_CLOSED: 'encerrada na fonte',
  MAX_AGE: 'idade máxima atingida',
  LINK_CLOSED: 'link de candidatura indisponível',
  EXPIRES_AT: 'prazo vencido',
  COMMUNITY_REPORTS: 'reports da comunidade',
  MODERATOR: 'moderação',
};

export function AdminPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [tab, setTab] = useState<'queue' | 'sources' | 'users'>('queue');
  const summary = useQuery({ queryKey: ['admin', 'summary'], queryFn: () => api<{ data: Summary }>('/admin/summary').then((r) => r.data), refetchInterval: 15_000 });
  const toast = useToast();
  const qc = useQueryClient();

  const sync = useMutation({
    mutationFn: () => api('/admin/sync', { method: 'POST' }),
    onSuccess: () => {
      toast('Sincronização iniciada');
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : 'Falha ao iniciar', 'error'),
  });
  const expire = useMutation({
    mutationFn: () => api<{ data: { expired: number } }>('/admin/expire', { method: 'POST' }),
    onSuccess: (r) => {
      toast(`${r.data.expired} vagas expiradas`);
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  return (
    <div className="container py-10">
      <PageHeader
        eyebrow="Administração"
        title="Central de moderação"
        description="Aprove indicações, revise duplicidades e acompanhe a saúde das fontes."
        actions={
          isAdmin && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => expire.mutate()} loading={expire.isPending}>
                <Timer className="h-4 w-4" /> Expirar vencidas
              </Button>
              <Button size="sm" onClick={() => sync.mutate()} loading={sync.isPending || summary.data?.syncRunning}>
                <RefreshCw className="h-4 w-4" /> {summary.data?.syncRunning ? 'Sincronizando…' : 'Sincronizar agora'}
              </Button>
            </div>
          )
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {QUEUES.map((q) => (
          <div key={q.status} className="surface p-4">
            <p className="muted text-xs">{q.label}</p>
            <p className="font-display text-2xl font-semibold tabular-nums">{formatNumber(summary.data?.jobs[q.status] ?? 0)}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 flex gap-1 border-b hairline" role="tablist">
        {(
          [
            ['queue', 'Fila de vagas'],
            ['sources', 'Fontes e sincronização'],
            ...(isAdmin ? [['users', 'Usuários']] : []),
          ] as Array<[typeof tab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn('-mb-px border-b-2 px-3 py-2.5 text-sm font-medium', tab === key ? 'border-volt-500' : 'muted border-transparent hover:text-[rgb(var(--fg))]')}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'queue' && <Queue />}
      {tab === 'sources' && <Sources summary={summary.data} canEdit={isAdmin} />}
      {tab === 'users' && isAdmin && <Users currentUserId={user!.id} />}
    </div>
  );
}

function Queue() {
  const [status, setStatus] = useState<AdminQueue>('PENDING');
  const [page, setPage] = useState(1);
  const qc = useQueryClient();
  const toast = useToast();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'jobs', status, page],
    queryFn: () => api<{ data: AdminJob[]; meta: { totalPages: number } }>('/admin/jobs', { query: { status, page } }),
  });
  const review = useMutation({
    mutationFn: ({ id, ...body }: { id: string; action: string; note?: string; duplicateOfId?: string }) =>
      api(`/admin/jobs/${id}/review`, { method: 'POST', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast('Vaga atualizada');
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : 'Erro', 'error'),
  });

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {QUEUES.map((q) => (
          <button
            key={q.status}
            onClick={() => {
              setStatus(q.status);
              setPage(1);
            }}
            className={cn('rounded-full border px-3 py-1 text-[13px]', status === q.status ? 'border-volt-500 bg-volt-500/10 text-volt-600 dark:text-volt-300' : 'hairline muted')}
          >
            {q.label}
          </button>
        ))}
      </div>
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : !data?.data.length ? (
        <EmptyState icon={ShieldCheck} title="Fila vazia" description="Nada para revisar nesta categoria." />
      ) : (
        <ul className="space-y-3">
          {data.data.map((job) => (
            <ReviewCard key={job.id} job={job} onAction={(action, extra) => review.mutate({ id: job.id, action, ...extra })} busy={review.isPending} />
          ))}
        </ul>
      )}
      {data && data.meta.totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
          <Button size="sm" variant="outline" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Próxima</Button>
        </div>
      )}
    </div>
  );
}

function ReviewCard({ job, onAction, busy }: { job: AdminJob; onAction: (action: string, extra?: { note?: string; duplicateOfId?: string }) => void; busy: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState('');
  return (
    <li className="surface p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className="muted text-sm">{job.company}</p>
          <h3 className="font-semibold">{job.title}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="volt">{SENIORITY_LABEL[job.seniority]}</Badge>
            <Badge>{WORK_MODE_LABEL[job.workMode]}</Badge>
            <Badge>{job.origin.name}</Badge>
            {job.noExperience && <Badge tone="violet">Sem experiência</Badge>}
          </div>
          <p className="muted mt-2 text-xs">
            Recebida em {formatDate(job.createdAt)}
            {job.submittedBy && ` · por ${job.submittedBy.name} (${job.submittedBy.email})`}
          </p>
          {job.reportCount > 0 && (
            <p className="mt-2 text-xs text-red-600 dark:text-red-400">
              {job.reportCount} report(s): {[...new Set(job.reports.map((r) => REPORT_LABEL[r.reason] ?? r.reason))].join(', ')}
            </p>
          )}
          {job.closedReason && (
            <p className="muted mt-1 text-xs">Encerrada: {CLOSED_LABEL[job.closedReason] ?? job.closedReason}</p>
          )}
          {job.duplicateOf && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
              <Copy className="h-3.5 w-3.5" /> Possível duplicata de{' '}
              <a href={`/vagas/${job.duplicateOf.slug}`} target="_blank" rel="noreferrer" className="underline">
                {job.duplicateOf.title} · {job.duplicateOf.company}
              </a>
            </p>
          )}
          <a href={safeHref(job.applyUrl)} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center gap-1 break-all text-xs text-volt-500 hover:underline">
            {job.applyUrl} <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {(job.status !== 'APPROVED' || job.reportCount > 0) && (
            <Button size="sm" onClick={() => onAction('approve', { note })} disabled={busy}>
              <Check className="h-4 w-4" /> {job.status === 'APPROVED' ? 'Manter no ar' : 'Aprovar'}
            </Button>
          )}
          {job.status !== 'REJECTED' && (
            <Button size="sm" variant="outline" onClick={() => onAction('reject', { note })} disabled={busy}>
              <X className="h-4 w-4" /> Recusar
            </Button>
          )}
          {job.status === 'APPROVED' && (
            <Button size="sm" variant="outline" onClick={() => onAction('expire')} disabled={busy}>
              <Timer className="h-4 w-4" /> Expirar
            </Button>
          )}
          {job.duplicateOf && job.status !== 'DUPLICATE' && (
            <Button size="sm" variant="ghost" onClick={() => onAction('mark-duplicate', { duplicateOfId: job.duplicateOf!.id })} disabled={busy}>
              <Copy className="h-4 w-4" /> Marcar duplicada
            </Button>
          )}
        </div>
      </div>
      <button onClick={() => setExpanded((e) => !e)} className="mt-3 text-xs font-medium text-volt-500 hover:underline">
        {expanded ? 'Ocultar descrição' : 'Ver descrição'}
      </button>
      {expanded && (
        <div className="mt-3 space-y-3">
          <p className="max-h-72 overflow-y-auto whitespace-pre-line rounded-xl bg-[rgb(var(--bg-subtle))] p-4 text-sm">{job.description}</p>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota para quem enviou (opcional)"
            maxLength={500}
            aria-label="Nota da moderação"
            className="w-full rounded-lg border hairline bg-transparent px-3 py-2 text-sm"
          />
        </div>
      )}
    </li>
  );
}

function Sources({ summary, canEdit }: { summary?: Summary; canEdit: boolean }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'sources'], queryFn: () => api<{ data: Source[] }>('/admin/sources').then((r) => r.data) });
  const toggle = async (s: Source) => {
    await api(`/admin/sources/${s.id}`, { method: 'PATCH', body: { enabled: !s.enabled } });
    qc.invalidateQueries({ queryKey: ['admin', 'sources'] });
  };
  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h2 className="mb-3 font-semibold">Fontes</h2>
        {!data?.length ? (
          <p className="muted text-sm">Nenhuma fonte registrada. Configure as variáveis de fontes na API e rode a sincronização.</p>
        ) : (
          <ul className="surface divide-y divide-[rgb(var(--border))]">
            {data.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="muted text-xs">
                    {s._count.jobs} ativas · {s.lastSyncAt ? `sincronizada ${timeAgo(s.lastSyncAt)}` : 'nunca sincronizada'}
                    {s.syncRuns[0]?.status === 'FAILED' && <span className="text-red-500"> · última execução falhou</span>}
                  </p>
                </div>
                {canEdit && (
                  <Button size="sm" variant={s.enabled ? 'outline' : 'primary'} onClick={() => toggle(s)}>
                    {s.enabled ? 'Desativar' : 'Ativar'}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-3 font-semibold">Execuções recentes</h2>
        <ul className="surface divide-y divide-[rgb(var(--border))] text-sm">
          {summary?.lastRuns.map((r) => (
            <li key={r.id} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{r.source.name}</span>
                <Badge tone={r.status === 'SUCCESS' ? 'success' : r.status === 'FAILED' ? 'danger' : 'warning'}>{r.status}</Badge>
              </div>
              <p className="muted mt-1 text-xs tabular-nums">
                {timeAgo(r.startedAt)} · {r.fetched} lidas · {r.created} novas · {r.updated} atualizadas · {r.skipped} ignoradas
              </p>
              {r.error && <p className="mt-1 break-all text-xs text-red-500">{r.error}</p>}
            </li>
          ))}
          {!summary?.lastRuns.length && <li className="muted p-4">Nenhuma execução ainda.</li>}
        </ul>
      </section>
    </div>
  );
}

function Users({ currentUserId }: { currentUserId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api<{ data: Array<{ id: string; name: string; email: string; role: Role; createdAt: string }> }>('/admin/users').then((r) => r.data),
  });
  const setRole = async (id: string, role: Role) => {
    await api(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } });
    qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    toast('Perfil atualizado');
  };
  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  return (
    <div className="surface overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="muted border-b hairline text-left text-xs uppercase tracking-wider">
          <tr>
            <th className="p-4 font-medium">Nome</th>
            <th className="p-4 font-medium">E-mail</th>
            <th className="p-4 font-medium">Desde</th>
            <th className="p-4 font-medium">Perfil</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[rgb(var(--border))]">
          {data?.map((u) => (
            <tr key={u.id}>
              <td className="p-4 font-medium">{u.name}</td>
              <td className="muted p-4">{u.email}</td>
              <td className="muted p-4">{formatDate(u.createdAt)}</td>
              <td className="p-4">
                <select
                  value={u.role}
                  disabled={u.id === currentUserId}
                  onChange={(e) => setRole(u.id, e.target.value as Role)}
                  aria-label={`Perfil de ${u.name}`}
                  className="h-8 rounded-lg border hairline bg-[rgb(var(--bg))] px-2"
                >
                  <option value="USER">Usuário</option>
                  <option value="MODERATOR">Moderador</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
