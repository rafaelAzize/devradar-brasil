import { motion } from 'framer-motion';
import { Bookmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useToggleFavorite } from '@/hooks/queries';
import { cn } from '@/lib/cn';

export function FavoriteButton({ jobId, active, className }: { jobId: string; active?: boolean; className?: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const toggle = useToggleFavorite();

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate(`/entrar?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    toggle.mutate(
      { jobId, favorite: !active },
      {
        onSuccess: () => toast(active ? 'Removida dos favoritos' : 'Vaga salva nos favoritos'),
        onError: () => toast('Não foi possível atualizar o favorito', 'error'),
      },
    );
  };

  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={onClick}
      aria-pressed={Boolean(active)}
      aria-label={active ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
      className={cn(
        'grid h-9 w-9 place-items-center rounded-lg transition-colors hover:bg-[rgb(var(--bg-subtle))]',
        active ? 'text-violet-500' : 'muted',
        className,
      )}
    >
      <Bookmark className="h-[18px] w-[18px]" fill={active ? 'currentColor' : 'none'} />
    </motion.button>
  );
}
