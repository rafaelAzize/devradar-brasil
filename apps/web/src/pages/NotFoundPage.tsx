import { Link } from 'react-router-dom';
import { buttonClass } from '@/components/ui/Button';
import { RadarMark } from '@/components/ui/Logo';

export function NotFoundPage() {
  return (
    <div className="container grid min-h-[60vh] place-items-center text-center">
      <div>
        <RadarMark animated className="mx-auto mb-6 h-14 w-14" />
        <p className="eyebrow">Erro 404</p>
        <h1 className="mt-2 text-3xl font-semibold">Fora do alcance do radar</h1>
        <p className="muted mt-2">A página que você procura não existe ou mudou de lugar.</p>
        <Link to="/vagas" className={buttonClass('primary', 'md', 'mt-6')}>
          Explorar vagas
        </Link>
      </div>
    </div>
  );
}
