import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

const EXAMPLES = ['estágio react remoto', 'júnior python em SP', 'trainee dados sem experiência', 'node typescript híbrido'];

export function SearchBar({
  defaultValue = '',
  onSearch,
  size = 'md',
  autoFocus,
}: {
  defaultValue?: string;
  onSearch: (q: string) => void;
  size?: 'md' | 'lg';
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const [hint, setHint] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  // Atalho "/" para focar a busca, como em grandes produtos dev
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);
  useEffect(() => {
    const id = setInterval(() => setHint((h) => (h + 1) % EXAMPLES.length), 3200);
    return () => clearInterval(id);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form onSubmit={submit} role="search" className="group relative w-full">
      <label htmlFor="busca" className="sr-only">
        Buscar vagas
      </label>
      <Search
        className={cn('muted pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-volt-500', size === 'lg' ? 'h-5 w-5' : 'h-4 w-4')}
        aria-hidden
      />
      <input
        id="busca"
        ref={inputRef}
        aria-keyshortcuts="/"
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => setValue(e.target.value)}
        placeholder={`Experimente: “${EXAMPLES[hint]}”`}
        maxLength={120}
        className={cn(
          'w-full rounded-2xl border hairline bg-[rgb(var(--bg))] pr-14 transition-all placeholder:text-[rgb(var(--fg-muted))]/80 focus:border-volt-500 focus:outline-none focus:ring-4 focus:ring-volt-500/15',
          size === 'lg' ? 'h-14 pl-12 pr-24 text-base shadow-card' : 'h-11 pl-11 pr-20 text-sm',
        )}
      />
      {!value && (
        <kbd
          aria-hidden
          className={cn(
            'muted pointer-events-none absolute top-1/2 hidden -translate-y-1/2 rounded-md border hairline px-1.5 font-mono text-[11px] leading-5 transition-opacity group-focus-within:opacity-0 sm:block',
            size === 'lg' ? 'right-14' : 'right-12',
          )}
        >
          /
        </kbd>
      )}
      <button
        type="submit"
        aria-label="Buscar"
        className={cn(
          'absolute right-2 top-1/2 grid -translate-y-1/2 place-items-center rounded-xl bg-volt-500 text-white transition-all hover:bg-volt-600 active:scale-95',
          size === 'lg' ? 'h-10 w-10' : 'h-8 w-8',
        )}
      >
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
