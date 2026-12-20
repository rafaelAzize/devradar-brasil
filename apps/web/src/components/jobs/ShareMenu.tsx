import { AnimatePresence, motion } from 'framer-motion';
import { Check, Link2, Linkedin, MessageCircle, Send, Share2, Twitter } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/toast';

export function shareLinks(url: string, text: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  return [
    { label: 'LinkedIn', icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: 'X / Twitter', icon: Twitter, href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/?text=${t}%20${u}` },
    { label: 'Telegram', icon: Send, href: `https://t.me/share/url?url=${u}&text=${t}` },
  ];
}

export function ShareMenu({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const text = `${title} — vi no DevRadar Brasil`;

  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const onShare = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title, text, url }).catch(() => undefined);
      return;
    }
    setOpen((o) => !o);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast('Link copiado');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="relative" ref={ref}>
      <Button variant="outline" onClick={onShare} aria-expanded={open} aria-haspopup="menu">
        <Share2 className="h-4 w-4" /> Compartilhar
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="surface absolute right-0 z-20 mt-2 w-52 p-1.5 shadow-card"
          >
            {shareLinks(url, text).map(({ label, icon: Icon, href }) => (
              <a
                key={label}
                role="menuitem"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-[rgb(var(--bg-subtle))]"
              >
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </a>
            ))}
            <button role="menuitem" onClick={copy} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-[rgb(var(--bg-subtle))]">
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4" />} Copiar link
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
