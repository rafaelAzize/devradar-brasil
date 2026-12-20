import { Github, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';

const REPO = 'https://github.com/rafaelAzize/devradar-brasil';

export function Footer() {
  return (
    <footer className="mt-24 border-t hairline">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="muted max-w-xs text-sm">
            Projeto open source que reúne vagas de estágio, trainee e júnior para quem está começando em tecnologia no Brasil.
          </p>
        </div>
        <FooterCol
          title="Produto"
          links={[
            ['Vagas', '/vagas'],
            ['Sem experiência', '/vagas?noExperience=true'],
            ['Estatísticas', '/estatisticas'],
            ['Indicar vaga', '/enviar-vaga'],
          ]}
        />
        <FooterCol
          title="Comunidade"
          links={[
            ['Código-fonte', REPO],
            ['Como contribuir', `${REPO}/blob/main/CONTRIBUTING.md`],
            ['Roadmap', `${REPO}/blob/main/ROADMAP.md`],
            ['Reportar problema', `${REPO}/issues/new/choose`],
          ]}
        />
        <FooterCol
          title="Transparência"
          links={[
            ['Sobre e fontes', '/sobre'],
            ['Segurança', `${REPO}/blob/main/SECURITY.md`],
            ['Licença MIT', `${REPO}/blob/main/LICENSE`],
          ]}
        />
      </div>
      <div className="border-t hairline">
        <div className="container flex flex-col items-center justify-between gap-3 py-6 text-xs sm:flex-row">
          <p className="muted">
            © {new Date().getFullYear()} DevRadar Brasil · Idealizado por <span className="text-[rgb(var(--fg))]">Rafael Azize</span>
          </p>
          <p className="muted inline-flex items-center gap-1.5">
            Feito com <Heart className="h-3 w-3 text-violet-500" aria-label="amor" /> pela comunidade ·
            <a href={REPO} className="inline-flex items-center gap-1 hover:text-[rgb(var(--fg))]" target="_blank" rel="noreferrer">
              <Github className="h-3.5 w-3.5" /> GitHub
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: Array<[string, string]> }) {
  return (
    <div>
      <p className="mb-3 text-sm font-semibold">{title}</p>
      <ul className="space-y-2">
        {links.map(([label, href]) => (
          <li key={href}>
            {href.startsWith('http') ? (
              <a href={href} target="_blank" rel="noreferrer" className="muted text-sm transition-colors hover:text-[rgb(var(--fg))]">
                {label}
              </a>
            ) : (
              <Link to={href} className="muted text-sm transition-colors hover:text-[rgb(var(--fg))]">
                {label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
