import { Trash2 } from 'lucide-react';
import { canEdit, removeToken, STATUSES, table, upsertToken, vttUi } from '../lib/table';

export function TokenInspector() {
  const { selected } = vttUi.use(), { tokens } = table.use();
  const t = tokens.find((x) => x.id === selected);
  if (!t) return null;
  const ok = canEdit(t);
  return (
    <div className="absolute left-gutter-md bottom-gutter-md z-20 themed-panel animate-drawer p-gutter-sm w-64 flex flex-col gap-gutter-xs">
      <div className="flex items-center gap-gutter-xs">
        <input className="themed-input font-bold" value={t.name} disabled={!ok} onChange={(e) => upsertToken({ ...t, name: e.target.value })} aria-label="Имя токена" />
        <button type="button" disabled={!ok} onClick={() => removeToken(t.id)} title="Удалить токен (Del)" className="themed-pill p-2 cursor-pointer"><Trash2 size={16} /></button>
      </div>
      <div className="grid grid-cols-4 gap-gutter-xs">
        {[1, 2, 3, 4].map((s) => <button key={s} type="button" disabled={!ok} onClick={() => upsertToken({ ...t, size: s })} className={`${t.size === s ? 'themed-btn-primary' : 'themed-pill'} py-1 text-label-sm font-bold themed-font-mono cursor-pointer`}>{s}x{s}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-gutter-xs">
        {STATUSES.map((s) => (
          <button key={s.key} type="button" disabled={!ok} onClick={() => upsertToken({ ...t, status: t.status === s.key ? '' : s.key })} className="themed-pill py-1 px-gutter-xs text-label-sm font-bold flex items-center gap-1 cursor-pointer"
            style={t.status === s.key ? { borderColor: s.color, boxShadow: `inset 0 0 0 1px ${s.color}` } : undefined}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />{s.label}
          </button>
        ))}
      </div>
      {!ok && <p className="themed-muted text-label-sm">Этот токен двигает только его владелец или мастер.</p>}
    </div>
  );
}
