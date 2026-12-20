import { Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JobCard, JobCardSkeleton } from '@/components/jobs/JobCard';
import { buttonClass } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useFavorites } from '@/hooks/queries';

export function FavoritesTab() {
  const { data, isLoading, isError, refetch } = useFavorites();
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (isLoading) return <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <JobCardSkeleton key={i} />)}</div>;
  if (!data?.length)
    return (
      <EmptyState
        icon={Bookmark}
        title="Nenhuma vaga salva"
        description="Use o ícone de marcador nas vagas para guardá-las aqui."
        action={<Link to="/vagas" className={buttonClass('primary')}>Explorar vagas</Link>}
      />
    );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.map((f, i) => (
        <JobCard key={f.job.id} job={f.job} index={i} />
      ))}
    </div>
  );
}
