import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'volt' | 'violet' | 'success' | 'warning' | 'danger';
const tones: Record<Tone, string> = {
  neutral: 'bg-[rgb(var(--bg-subtle))] text-[rgb(var(--fg-muted))] ring-[rgb(var(--border))]',
  volt: 'bg-volt-500/10 text-volt-600 ring-volt-500/20 dark:text-volt-300',
  violet: 'bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400',
  success: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
  warning: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
  danger: 'bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400',
};

export function Badge({ tone = 'neutral', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone], className)}>
      {children}
    </span>
  );
}
