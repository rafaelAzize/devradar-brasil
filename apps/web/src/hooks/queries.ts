import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Alert, Application, ApplicationStatus, Job, JobDetail, Notification, Paginated, Stats, Technology } from '@/lib/types';
import { useAuth } from '@/context/auth';

export type JobFilters = {
  q?: string;
  technologies?: string[];
  seniority?: string[];
  workMode?: string[];
  state?: string;
  noExperience?: boolean;
  sort?: 'recent' | 'oldest';
  page?: number;
  pageSize?: number;
};

export function useJobs(filters: JobFilters) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['jobs', filters, user?.id],
    queryFn: () => api<Paginated<Job>>('/jobs', { query: filters }),
    placeholderData: keepPreviousData,
  });
}

export function useJob(slug: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['job', slug, user?.id],
    queryFn: () => api<{ data: JobDetail }>(`/jobs/${encodeURIComponent(slug!)}`).then((r) => r.data),
    enabled: Boolean(slug),
  });
}

export function useTechnologies() {
  return useQuery({
    queryKey: ['technologies'],
    queryFn: () => api<{ data: Technology[] }>('/meta/technologies').then((r) => r.data),
    staleTime: Infinity,
  });
}

export function useTechnologyMap() {
  const { data } = useTechnologies();
  return new Map((data ?? []).map((t) => [t.slug, t.label]));
}

export function useStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: () => api<{ data: Stats }>('/stats/overview').then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}

export function useSources() {
  return useQuery({
    queryKey: ['sources'],
    queryFn: () =>
      api<{ data: Array<{ key: string; name: string; url: string; kind: string; lastSyncAt: string | null; activeJobs: number }> }>(
        '/meta/sources',
      ).then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}

export function useFavorites() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: () => api<{ data: Array<{ savedAt: string; job: Job }> }>('/favorites').then((r) => r.data),
    enabled: Boolean(user),
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, favorite }: { jobId: string; favorite: boolean }) =>
      api(`/favorites/${jobId}`, { method: favorite ? 'PUT' : 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['favorites'] });
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['job'] });
    },
  });
}

export function useApplications() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['applications', user?.id],
    queryFn: () => api<{ data: Application[] }>('/applications').then((r) => r.data),
    enabled: Boolean(user),
  });
}

export function useTrackApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { jobId: string; status: ApplicationStatus; notes?: string }) =>
      api('/applications', { method: 'POST', body: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  });
}

export function useUpdateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status?: ApplicationStatus; notes?: string | null }) =>
      api(`/applications/${id}`, { method: 'PATCH', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  });
}

export function useDeleteApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/applications/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  });
}

export function useAlerts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['alerts', user?.id],
    queryFn: () => api<{ data: Alert[] }>('/alerts').then((r) => r.data),
    enabled: Boolean(user),
  });
}

export function useNotifications() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => api<{ data: Notification[]; meta: { unread: number } }>('/notifications'),
    enabled: Boolean(user),
    refetchInterval: 5 * 60_000,
  });
}
