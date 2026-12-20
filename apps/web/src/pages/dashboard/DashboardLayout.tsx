import { motion } from 'framer-motion';
import { Bell, Bookmark, ClipboardList, Radar, Send } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { cn } from '@/lib/cn';

const TABS = [
  { to: '/painel', end: true, label: 'Favoritos', icon: Bookmark },
  { to: '/painel/candidaturas', label: 'Candidaturas', icon: ClipboardList },
  { to: '/painel/alertas', label: 'Alertas', icon: Radar },
  { to: '/painel/notificacoes', label: 'Notificações', icon: Bell },
  { to: '/painel/indicacoes', label: 'Indicações', icon: Send },
];

export function DashboardLayout() {
  const { user } = useAuth();
  return (
    <div className="container py-10">
      <p className="eyebrow mb-2">Meu painel</p>
      <h1 className="text-3xl font-semibold">Olá, {user?.name.split(' ')[0]}</h1>
      <nav className="-mx-5 mt-6 overflow-x-auto px-5" aria-label="Seções do painel">
        <ul className="flex min-w-max gap-1 border-b hairline">
          {TABS.map(({ to, end, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn('relative flex items-center gap-2 px-3 py-3 text-sm font-medium transition-colors', isActive ? 'text-[rgb(var(--fg))]' : 'muted hover:text-[rgb(var(--fg))]')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-4 w-4" aria-hidden /> {label}
                    {isActive && <motion.span layoutId="dash-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-volt-500" />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="pt-8">
        <Outlet />
      </div>
    </div>
  );
}
