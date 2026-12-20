import { AnimatePresence, motion } from 'framer-motion';
import { Bell, LogOut, Menu, Moon, Shield, Sun, User as UserIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { buttonClass } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/context/theme';
import { useNotifications } from '@/hooks/queries';
import { cn } from '@/lib/cn';

const NAV = [
  { to: '/vagas', label: 'Vagas' },
  { to: '/estatisticas', label: 'Estatísticas' },
  { to: '/enviar-vaga', label: 'Indicar vaga' },
  { to: '/sobre', label: 'Sobre' },
];

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className={buttonClass('ghost', 'icon')}
      aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -90, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          exit={{ rotate: 90, opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function Header() {
  const { user, logout, isStaff } = useAuth();
  const { data: notifications } = useNotifications();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const unread = notifications?.meta.unread ?? 0;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition-colors duration-300',
        scrolled ? 'hairline bg-[rgb(var(--bg))]/80 backdrop-blur-xl' : 'border-transparent bg-transparent',
      )}
    >
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-lg focus:bg-volt-500 focus:px-3 focus:py-2 focus:text-white">
        Pular para o conteúdo
      </a>
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link to="/" aria-label="DevRadar Brasil — início">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'text-[rgb(var(--fg))]' : 'muted hover:text-[rgb(var(--fg))]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <motion.span layoutId="nav-dot" className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-volt-500" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          {user ? (
            <>
              <Link to="/painel/notificacoes" className={cn(buttonClass('ghost', 'icon'), 'relative')} aria-label={`Notificações${unread ? ` (${unread} novas)` : ''}`}>
                <Bell className="h-[18px] w-[18px]" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-violet-500 px-1 text-[10px] font-semibold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              {isStaff && (
                <Link to="/admin" className={cn(buttonClass('ghost', 'icon'), 'hidden sm:inline-flex')} aria-label="Painel administrativo">
                  <Shield className="h-[18px] w-[18px]" />
                </Link>
              )}
              <Link to="/painel" className={cn(buttonClass('outline', 'sm'), 'ml-1 hidden sm:inline-flex')}>
                <UserIcon className="h-3.5 w-3.5" />
                {user.name.split(' ')[0]}
              </Link>
              <button onClick={logout} className={cn(buttonClass('ghost', 'icon'), 'hidden sm:inline-flex')} aria-label="Sair">
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-1 sm:flex">
              <Link to="/entrar" className={buttonClass('ghost', 'sm')}>
                Entrar
              </Link>
              <Link to="/cadastro" className={buttonClass('secondary', 'sm')}>
                Criar conta
              </Link>
            </div>
          )}
          <button
            className={cn(buttonClass('ghost', 'icon'), 'lg:hidden')}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label="Abrir menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu-mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t hairline bg-[rgb(var(--bg))] lg:hidden"
            aria-label="Menu móvel"
          >
            <div className="container flex flex-col gap-1 py-4">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} className="rounded-lg px-3 py-2.5 font-medium hover:bg-[rgb(var(--bg-subtle))]">
                  {item.label}
                </NavLink>
              ))}
              <div className="my-2 border-t hairline" />
              {user ? (
                <>
                  <NavLink to="/painel" className="rounded-lg px-3 py-2.5 font-medium hover:bg-[rgb(var(--bg-subtle))]">
                    Meu painel
                  </NavLink>
                  {isStaff && (
                    <NavLink to="/admin" className="rounded-lg px-3 py-2.5 font-medium hover:bg-[rgb(var(--bg-subtle))]">
                      Administração
                    </NavLink>
                  )}
                  <button onClick={logout} className="rounded-lg px-3 py-2.5 text-left font-medium hover:bg-[rgb(var(--bg-subtle))]">
                    Sair
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/entrar" className={buttonClass('outline')}>
                    Entrar
                  </Link>
                  <Link to="/cadastro" className={buttonClass('secondary')}>
                    Criar conta
                  </Link>
                </div>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
