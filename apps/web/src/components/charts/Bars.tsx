import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { formatNumber } from '@/lib/format';

/**
 * Barras horizontais de série única: um só tom (azul elétrico), rótulo e valor
 * em tinta de texto, extremidade arredondada ancorada à base.
 */
export function HorizontalBars({
  items,
  onSelect,
  label,
}: {
  items: Array<{ key: string; label: string; value: number }>;
  onSelect?: (key: string) => void;
  label: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5" aria-label={label}>
      {items.map((item, i) => {
        const content = (
          <>
            <span className="w-28 shrink-0 truncate text-left text-sm sm:w-36">{item.label}</span>
            <span className="relative h-6 flex-1 overflow-hidden" aria-hidden>
              <motion.span
                initial={{ width: 0 }}
                whileInView={{ width: `${(item.value / max) * 100}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-1 left-0 rounded-r-[4px] bg-volt-500 transition-colors group-hover:bg-volt-600 dark:bg-volt-400 dark:group-hover:bg-volt-300"
              />
            </span>
            <span className="w-12 shrink-0 text-right font-mono text-xs tabular-nums text-[rgb(var(--fg-muted))]">
              {formatNumber(item.value)}
            </span>
          </>
        );
        return (
          <li key={item.key}>
            {onSelect ? (
              <button
                onClick={() => onSelect(item.key)}
                className="group flex w-full items-center gap-3 rounded-lg px-1 py-0.5 hover:bg-[rgb(var(--bg-subtle))]"
                aria-label={`${item.label}: ${item.value} vagas. Ver vagas`}
              >
                {content}
              </button>
            ) : (
              <div className="group flex items-center gap-3 px-1 py-0.5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Colunas por dia com tooltip ao passar o mouse/foco. */
/** Completa os dias sem publicação com zero, para o eixo do tempo ficar contínuo. */
export function fillDays(points: Array<{ day: string; count: number }>, days = 30, today = new Date()) {
  const byDay = new Map(points.map((p) => [p.day, p.count]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i)));
    const day = d.toISOString().slice(0, 10);
    return { day, count: byDay.get(day) ?? 0 };
  });
}

export function Timeline({ points: raw }: { points: Array<{ day: string; count: number }> }) {
  const [active, setActive] = useState<number | null>(null);
  const points = useMemo(() => fillDays(raw), [raw]);
  const max = Math.max(1, ...points.map((p) => p.count));
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  if (!raw.length) return <p className="muted text-sm">Sem dados no período.</p>;

  return (
    <div>
      <div className="relative flex h-44 items-end gap-[2px] border-b hairline" role="list" aria-label="Vagas publicadas por dia">
        {points.map((p, i) => (
          <div
            key={p.day}
            role="listitem"
            tabIndex={0}
            aria-label={`${fmt(p.day)}: ${p.count} vagas`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="relative flex h-full flex-1 items-end focus:outline-none"
          >
            <motion.div
              initial={{ height: 0 }}
              whileInView={{ height: p.count ? `${Math.max(3, (p.count / max) * 100)}%` : 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.015 }}
              className={`w-full rounded-t-[4px] transition-colors ${active === i ? 'bg-volt-600 dark:bg-volt-300' : 'bg-volt-500 dark:bg-volt-400'}`}
            />
            {active === i && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs text-white shadow-lg dark:bg-white dark:text-ink-950">
                <span className="font-medium">{p.count} vagas</span> · {fmt(p.day)}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="muted mt-2 flex justify-between text-xs">
        <span>{fmt(points[0]!.day)}</span>
        <span>{fmt(points[points.length - 1]!.day)}</span>
      </div>
    </div>
  );
}
