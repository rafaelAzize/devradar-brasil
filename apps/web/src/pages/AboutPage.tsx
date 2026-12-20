import { ExternalLink, Github } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { PageHeader, Skeleton } from '@/components/ui/States';
import { useSources } from '@/hooks/queries';
import { formatNumber, safeHref, timeAgo } from '@/lib/format';

export function AboutPage() {
  const { data: sources, isLoading } = useSources();
  return (
    <div className="container max-w-3xl py-10">
      <PageHeader
        eyebrow="Sobre"
        title="Um radar aberto para a próxima geração de devs"
        description="O DevRadar Brasil é um projeto open source idealizado por Rafael Azize para facilitar o acesso de pessoas iniciantes às oportunidades em tecnologia."
      />
      <div className="space-y-5 leading-relaxed">
        <p>
          Vagas de estágio, trainee e júnior costumam estar espalhadas em dezenas de sites. O DevRadar reúne essas oportunidades a partir de{' '}
          <strong>fontes públicas e autorizadas</strong>, classifica cada uma automaticamente e sempre redireciona para a página oficial de candidatura.
        </p>
        <p>
          Respeitamos os termos de uso de cada fonte: utilizamos apenas APIs públicas e repositórios abertos, com sincronização periódica e
          atribuição visível. Não publicamos vagas fictícias e removemos vagas encerradas automaticamente.
        </p>
      </div>

      <h2 className="mb-4 mt-12 text-xl font-semibold">Fontes monitoradas</h2>
      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : sources?.length ? (
        <ul className="surface divide-y divide-[rgb(var(--border))]">
          {sources.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium hover:text-volt-500">
                  {s.name} <ExternalLink className="h-3 w-3" />
                </a>
                <p className="muted text-xs">{s.lastSyncAt ? `Sincronizada ${timeAgo(s.lastSyncAt)}` : 'Aguardando primeira sincronização'}</p>
              </div>
              <span className="muted shrink-0 text-sm tabular-nums">{formatNumber(s.activeJobs)} vagas</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted text-sm">Nenhuma fonte sincronizada ainda.</p>
      )}

      <div className="surface mt-12 flex flex-col items-start gap-4 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-semibold">Quer contribuir?</h2>
          <p className="muted text-sm">Novos conectores, melhorias de acessibilidade, traduções — toda ajuda é bem-vinda.</p>
        </div>
        <a href="https://github.com/rafaelAzize/devradar-brasil" target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
          <Github className="h-4 w-4" /> Ver no GitHub
        </a>
      </div>
    </div>
  );
}
