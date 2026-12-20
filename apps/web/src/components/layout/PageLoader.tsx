import { RadarMark } from '@/components/ui/Logo';

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Carregando">
      <RadarMark animated className="h-10 w-10 opacity-80" />
    </div>
  );
}
