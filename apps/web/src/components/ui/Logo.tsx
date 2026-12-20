import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * Marca DevRadar: anéis de radar abertos no quadrante do feixe de varredura (azul elétrico)
 * e um "blip" violeta — a oportunidade detectada. Os anéis usam currentColor, então a marca
 * se adapta sozinha aos modos claro e escuro. Arquivos estáticos em /public/brand.
 */
export function RadarMark({ className, animated = false }: { className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={cn('h-8 w-8 text-ink-900 dark:text-white', className)}>
      <defs>
        <linearGradient id={`beam-${id}`} x1="32" y1="32" x2="54" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2F5BFF" stopOpacity=".35" />
          <stop offset="1" stopColor="#2F5BFF" />
        </linearGradient>
      </defs>
      <path
        d="M32 32 L32 5 A27 27 0 0 1 59 32 Z"
        fill={`url(#beam-${id})`}
        className={cn(animated && 'animate-[beam_3.2s_ease-in-out_infinite]')}
      />
      <path d="M32 5 A27 27 0 1 0 59 32" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M32 18 A14 14 0 1 0 46 32" stroke="currentColor" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="5" fill="currentColor" />
      {animated && (
        <circle
          cx="17.5"
          cy="46.5"
          r="3.6"
          className="origin-[17.5px_46.5px] animate-[blip_2.4s_cubic-bezier(0,0,.2,1)_infinite] fill-violet-500"
        />
      )}
      <circle cx="17.5" cy="46.5" r="3.6" className="fill-violet-500" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <RadarMark animated className="h-8 w-8" />
      <span className="font-display text-[19px] font-semibold leading-none tracking-[-0.035em]">
        devradar<span className="ml-1 font-normal text-[rgb(var(--fg-muted))]">brasil</span>
      </span>
    </span>
  );
}
