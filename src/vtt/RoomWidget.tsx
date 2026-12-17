import { useState } from 'react';
import { Ico } from '../components/ui';
import { genCode, joinRoom, leaveRoom, normalizeCode, room } from '../lib/room';
import { cloudEnabled } from '../lib/supabase';
import { profile } from '../lib/profile';
import { toast } from '../lib/ui';
import { avatarFor } from '../lib/util';
import { vttUi } from '../lib/table';

export function RoomWidget() {
  const r = room.use(), { panel } = vttUi.use(), me = profile.use();
  const [code, setCode] = useState('');
  const open = panel === 'room', online = r.status !== 'offline';
  const copy = async () => { if (!r.code) return; try { await navigator.clipboard.writeText(r.code); toast('Код комнаты скопирован'); } catch { toast(r.code); } };
  const join = () => { const c = normalizeCode(code); if (!c) { toast('Введите код вида DND-123456'); return; } joinRoom(c, 'player'); setCode(''); };
  const peers = r.peers.slice(0, 2);
  return (
    <div className="absolute top-gutter-md right-gutter-md z-30 flex flex-col items-end gap-gutter-xs">
      <div className="themed-panel px-gutter-md py-gutter-sm flex items-center gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="themed-font-mono text-mono-md font-bold">{r.code ? `КОД: ${r.code}` : 'КОД: ———'}</span>
          <button type="button" onClick={copy} disabled={!r.code} title="Копировать код комнаты" className="themed-pill p-1 cursor-pointer"><Ico n="content_copy" className="text-body-md" /></button>
        </div>
        <div className="h-5 w-px" style={{ backgroundColor: 'var(--t-border-subtle)' }} />
        <div className="flex items-center -space-x-2">
          <img src={me.avatar || avatarFor(me.nickname)} alt="Вы" className="w-7 h-7 rounded-full object-cover" style={{ border: '2px solid var(--t-accent-2)' }} />
          {peers.map((p) => <img key={p.id} src={avatarFor(p.name)} alt={p.name} title={p.name} className="w-7 h-7 rounded-full object-cover" style={{ border: `2px solid var(${p.role === 'dm' ? '--t-accent' : '--t-accent-2'})` }} />)}
          {r.peers.length > 2 && <span className="w-7 h-7 rounded-full flex items-center justify-center text-label-sm font-bold themed-surface-2">+{r.peers.length - 2}</span>}
        </div>
        <button type="button" onClick={() => vttUi.set({ panel: open ? null : 'room' }, true)} className="themed-btn-primary px-gutter-sm py-1 text-label-sm font-bold cursor-pointer">{online ? (r.role === 'dm' ? 'Стол · Мастер' : 'Стол · Игрок') : 'Создать / Войти в стол'}</button>
      </div>
      {open && (
        <div className="themed-panel animate-dice-pop p-gutter-md w-80 flex flex-col gap-gutter-sm">
          {!online ? (
            <>
              <button type="button" onClick={() => { joinRoom(genCode(), 'dm'); toast('Комната создана — передайте код игрокам'); }} className="themed-btn-primary w-full py-gutter-sm text-label-lg font-bold cursor-pointer">Создать комнату</button>
              <div className="themed-muted text-label-sm text-center">или</div>
              <label className="text-label-sm font-bold">Подключиться к столу</label>
              <div className="flex gap-gutter-xs">
                <input className="themed-input themed-font-mono" placeholder="DND-123456" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && join()} />
                <button type="button" onClick={join} className="themed-btn-primary px-gutter-md text-label-sm font-bold cursor-pointer">Войти</button>
              </div>
              <p className="themed-muted text-label-sm">{cloudEnabled ? 'Игра идёт через Supabase Realtime — подключиться можно с любого устройства.' : 'Supabase не подключён: комнаты работают между вкладками этого браузера. Добавьте ключи в .env для онлайн-игры.'}</p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="themed-font-mono text-title-lg font-bold">{r.code}</span>
                <button type="button" onClick={copy} className="themed-pill px-gutter-sm py-1 text-label-sm font-bold cursor-pointer">Скопировать код</button>
              </div>
              <div className="themed-muted text-label-sm uppercase tracking-wider font-bold">За столом ({r.peers.length + 1})</div>
              <ul className="flex flex-col gap-1 max-h-40 overflow-y-auto text-body-md">
                <li className="flex items-center justify-between"><span>{me.nickname} (вы)</span><span className="themed-muted text-label-sm">{r.role === 'dm' ? 'Мастер' : 'Игрок'}</span></li>
                {r.peers.map((p) => <li key={p.id} className="flex items-center justify-between"><span>{p.name}</span><span className="themed-muted text-label-sm">{p.role === 'dm' ? 'Мастер' : 'Игрок'}</span></li>)}
              </ul>
              <p className="themed-muted text-label-sm">{r.status === 'connecting' ? 'Подключение…' : r.transport === 'supabase' ? 'Онлайн · Supabase Realtime' : 'Локально · между вкладками браузера'}</p>
              <button type="button" onClick={() => { leaveRoom(); vttUi.set({ panel: null }, true); }} className="themed-pill w-full py-gutter-xs text-label-sm font-bold cursor-pointer">Покинуть стол</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
