import { AnimatePresence, motion } from 'framer-motion';
import { Flag } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/cn';

const REASONS = [
  { value: 'CLOSED', label: 'A vaga já foi encerrada' },
  { value: 'BROKEN_LINK', label: 'O link de candidatura não funciona' },
  { value: 'NOT_JUNIOR', label: 'Não é para iniciantes' },
  { value: 'SCAM', label: 'Parece golpe ou cobra do candidato' },
  { value: 'OTHER', label: 'Outro problema' },
] as const;

/** A comunidade ajuda a manter o radar limpo: reports suficientes tiram a vaga do ar. */
export function ReportJob({ jobId, slug }: { jobId: string; slug: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]['value']>('CLOSED');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setSending(true);
    try {
      const res = await api<{ data: { hidden: boolean } }>(`/jobs/${jobId}/report`, { method: 'POST', body: { reason } });
      setSent(true);
      setOpen(false);
      toast(res.data.hidden ? 'Obrigado! A vaga foi retirada do ar para revisão.' : 'Obrigado! Vamos verificar esta vaga.');
      qc.invalidateQueries({ queryKey: ['jobs'] });
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Não foi possível enviar', 'error');
      if (err instanceof ApiError && err.status === 409) setSent(true);
    } finally {
      setSending(false);
    }
  };

  if (sent) return <p className="muted px-1 text-xs">Obrigado por ajudar a manter o radar atualizado.</p>;

  return (
    <div className="px-1">
      <button
        onClick={() => (user ? setOpen((o) => !o) : navigate(`/entrar?next=/vagas/${slug}`))}
        className="muted inline-flex items-center gap-1.5 text-xs transition-colors hover:text-[rgb(var(--fg))]"
        aria-expanded={open}
      >
        <Flag className="h-3.5 w-3.5" aria-hidden /> A vaga encerrou ou tem algum problema?
      </button>
      <AnimatePresence>
        {open && (
          <motion.fieldset
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <legend className="sr-only">Motivo do report</legend>
            <div className="mt-3 space-y-1.5">
              {REASONS.map((r) => (
                <label
                  key={r.value}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                    reason === r.value ? 'border-volt-500/60 bg-volt-500/5' : 'hairline',
                  )}
                >
                  <input type="radio" name="reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="accent-volt-500" />
                  {r.label}
                </label>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={submit} loading={sending}>
                Enviar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
            </div>
          </motion.fieldset>
        )}
      </AnimatePresence>
    </div>
  );
}
