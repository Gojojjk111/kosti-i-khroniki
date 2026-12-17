import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { toasts } from '../lib/ui';

export const Ico = ({ n, className = '' }: { n: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{n}</span>
);

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md" style={{ backgroundColor: 'rgba(8,6,4,0.65)' }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`themed-panel animate-dice-pop p-gutter-lg w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto`} role="dialog" aria-label={title}>
        <div className="flex items-center justify-between mb-gutter-md pb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>
          <h2 className="themed-font-head text-headline-md font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="themed-pill p-1 cursor-pointer" aria-label="Закрыть"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toasts() {
  const { list } = toasts.use();
  return (
    <div className="fixed top-[72px] left-1/2 z-[60] flex flex-col gap-gutter-xs items-center pointer-events-none" style={{ transform: 'translateX(-50%)' }}>
      {list.map((t) => (
        <div key={t.id} className="themed-panel animate-toast px-gutter-md py-gutter-sm text-label-lg font-bold" style={{ backgroundColor: 'var(--t-header)', color: 'var(--t-text-inv)', transform: 'translateX(0)' }}>{t.text}</div>
      ))}
    </div>
  );
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex flex-col gap-1"><span className="themed-muted text-label-sm font-bold">{label}</span>{children}</label>
);
