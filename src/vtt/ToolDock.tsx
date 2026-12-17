import { useRef, useState } from 'react';
import { Ico } from '../components/ui';
import { archive } from '../lib/archive';
import { character } from '../lib/character';
import { putShared } from '../lib/media';
import { isDM } from '../lib/room';
import { addFogOps as _a, addToken, patchGrid, patchMapScale, setFogAll, setMap, table, vttUi, type Tool } from '../lib/table';
import { goTab, toast } from '../lib/ui';
import { avatarFor, downscale, fileToSmallDataURL } from '../lib/util';
import { vttEngine } from './engine';
void _a;

const TOOLS: { id: Tool; icon: string; title: string }[] = [
  { id: 'cursor', icon: 'near_me', title: 'Курсор' },
  { id: 'ruler', icon: 'straighten', title: 'Линейка замера дистанции' },
  { id: 'fog', icon: 'cloud', title: 'Кисть тумана войны' },
];

export function ToolDock() {
  const { tool, panel } = vttUi.use();
  const dm = isDM();
  const act = (on: boolean) => (on ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : { backgroundColor: 'transparent', color: 'var(--t-text)' });
  const pick = (t: Tool) => {
    if (t === 'fog' && !dm) { toast('Туманом войны управляет только мастер'); return; }
    vttUi.set({ tool: t, panel: t === 'fog' ? 'fog' : null, selected: t === 'cursor' ? vttUi.get().selected : null }, true);
  };
  const toggle = (p: 'grid' | 'token') => vttUi.set({ panel: panel === p ? null : p }, true);
  return (
    <>
      <aside aria-label="Инструменты мастера" className="absolute left-gutter-md top-1/2 -translate-y-1/2 z-20 themed-panel p-gutter-sm flex flex-col gap-gutter-sm">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" title={t.title} onClick={() => pick(t.id)} className={`tool-btn w-11 h-11 flex items-center justify-center rounded cursor-pointer ${t.id === 'fog' && !dm ? 'opacity-40' : ''}`} style={act(tool === t.id)}>
            <Ico n={t.icon} className="text-title-lg" />
          </button>
        ))}
        <button type="button" title="Настройки сетки и карты" onClick={() => toggle('grid')} className="tool-btn w-11 h-11 flex items-center justify-center rounded cursor-pointer" style={act(panel === 'grid')}><Ico n="grid_on" className="text-title-lg" /></button>
        <button type="button" title="Добавить токен" onClick={() => toggle('token')} className="tool-btn w-11 h-11 flex items-center justify-center rounded cursor-pointer" style={act(panel === 'token')}><Ico n="person_add" className="text-title-lg" /></button>
        <div className="h-px w-full" style={{ backgroundColor: 'var(--t-border-subtle)' }} />
        <button type="button" title="Быстрый доступ к Архиву картинок" onClick={() => goTab('archive')} className="w-11 h-11 flex items-center justify-center rounded hover:opacity-80 cursor-pointer"><Ico n="photo_library" className="text-title-lg" /></button>
      </aside>
      {panel === 'grid' && <GridPanel />}
      {panel === 'token' && <TokenPanel />}
      {panel === 'fog' && tool === 'fog' && <FogPanel />}
    </>
  );
}

const PanelBox = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="absolute left-[92px] top-1/2 -translate-y-1/2 z-20 themed-panel animate-drawer p-gutter-md w-72 max-h-[calc(100%-32px)] overflow-y-auto flex flex-col gap-gutter-sm">
    <div className="themed-font-head text-title-md font-bold pb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>{title}</div>
    {children}
  </div>
);
const Row = ({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1"><div className="flex justify-between text-label-sm font-bold"><span>{label}</span>{value && <span className="themed-font-mono themed-muted">{value}</span>}</div>{children}</div>
);

function GridPanel() {
  const t = table.use(), g = t.grid, dm = isDM();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (f?: File) => {
    if (!f) return; setBusy(true);
    try {
      if (!f.type.startsWith('image/')) { toast('Нужен файл изображения'); return; }
      const { blob, w, h } = await downscale(f, 4096, 'image/jpeg', 0.9);
      await setMap(await putShared(blob, 'maps'), f.name.replace(/\.[^.]+$/, ''), w, h);
    } catch { toast('Не удалось загрузить карту'); } finally { setBusy(false); if (file.current) file.current.value = ''; }
  };
  return (
    <PanelBox title="Сетка и карта">
      <label className="flex items-center gap-gutter-sm text-body-md cursor-pointer"><input type="checkbox" checked={g.on} onChange={(e) => patchGrid({ on: e.target.checked })} /> Показывать сетку</label>
      <label className="flex items-center gap-gutter-sm text-body-md cursor-pointer"><input type="checkbox" checked={g.snap} onChange={(e) => patchGrid({ snap: e.target.checked })} /> Токены прилипают к сетке</label>
      <Row label="Размер клетки" value={`${g.size} px`}><input type="range" min={24} max={200} step={4} value={g.size} disabled={!dm} onChange={(e) => patchGrid({ size: +e.target.value })} /></Row>
      <Row label="Прозрачность линий" value={`${Math.round(g.opacity * 100)}%`}><input type="range" min={0.05} max={1} step={0.05} value={g.opacity} onChange={(e) => patchGrid({ opacity: +e.target.value })} /></Row>
      <Row label="Цвет сетки">
        <div className="flex items-center gap-gutter-xs">
          <input type="color" value={g.color ?? '#b08d57'} onChange={(e) => patchGrid({ color: e.target.value })} className="w-10 h-8 p-0 border-0 bg-transparent cursor-pointer" />
          <button type="button" onClick={() => patchGrid({ color: null })} className={`themed-pill px-gutter-sm py-1 text-label-sm font-bold cursor-pointer ${g.color ? '' : 'themed-accent-text'}`}>По теме</button>
        </div>
      </Row>
      <Row label="Футов в клетке"><input type="number" min={1} max={100} className="themed-input" value={g.cellFt} onChange={(e) => patchGrid({ cellFt: Math.max(1, +e.target.value || 5) })} /></Row>
      <div className="h-px" style={{ backgroundColor: 'var(--t-border-subtle)' }} />
      <Row label="Масштаб карты" value={`${Math.round(t.map.scale * 100)}%`}><input type="range" min={0.25} max={3} step={0.05} value={t.map.scale} disabled={!dm} onChange={(e) => patchMapScale(+e.target.value)} /></Row>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
      <button type="button" disabled={!dm || busy} onClick={() => file.current?.click()} className="themed-btn-primary w-full py-gutter-xs text-label-sm font-bold cursor-pointer">{busy ? 'Загрузка…' : 'Загрузить карту с компьютера'}</button>
      <button type="button" disabled={!dm} onClick={() => goTab('archive')} className="themed-pill w-full py-gutter-xs text-label-sm font-bold cursor-pointer">Выбрать из Архива медиа</button>
      <button type="button" onClick={() => vttEngine?.fit()} className="themed-pill w-full py-gutter-xs text-label-sm font-bold cursor-pointer">Вписать карту в экран</button>
    </PanelBox>
  );
}

function TokenPanel() {
  const { items } = archive.use(), c = character.use();
  const toks = items.filter((i) => i.kind === 'token');
  const [name, setName] = useState(''), [size, setSize] = useState(1), [img, setImg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const mine = c.avatar || avatarFor(c.name);
  const own = async (f?: File) => { if (f) setImg(await fileToSmallDataURL(f, 192, 'image/png')); };
  return (
    <PanelBox title="Новый токен">
      <input className="themed-input" placeholder="Имя токена" value={name} onChange={(e) => setName(e.target.value)} />
      <Row label="Размер">
        <div className="grid grid-cols-4 gap-gutter-xs">{[1, 2, 3, 4].map((s) => <button key={s} type="button" onClick={() => setSize(s)} className={`${size === s ? 'themed-btn-primary' : 'themed-pill'} py-1 text-label-sm font-bold themed-font-mono cursor-pointer`}>{s}x{s}</button>)}</div>
      </Row>
      <Row label="Картинка">
        <div className="grid grid-cols-5 gap-gutter-xs">
          <button type="button" onClick={() => { setImg(null); }} title="Без картинки" className={`${img === null ? 'themed-btn-primary' : 'themed-pill'} aspect-square flex items-center justify-center cursor-pointer`}><Ico n="block" className="text-title-md" /></button>
          <button type="button" onClick={() => { setImg(mine); if (!name) setName(c.name.split(' ')[0]); }} title="Мой персонаж" className="aspect-square overflow-hidden rounded cursor-pointer" style={{ border: `2px solid ${img === mine ? 'var(--t-accent)' : 'var(--t-border-subtle)'}` }}><img src={mine} alt="" className="w-full h-full object-cover" /></button>
          {toks.slice(0, 8).map((t) => <button key={t.id} type="button" title={t.name} onClick={() => { setImg(t.thumb ?? null); setSize(t.size); if (!name) setName(t.name); }} className="aspect-square overflow-hidden rounded cursor-pointer" style={{ border: `2px solid ${img && img === t.thumb ? 'var(--t-accent)' : 'var(--t-border-subtle)'}` }}>{t.thumb && <img src={t.thumb} alt="" className="w-full h-full object-cover" />}</button>)}
          <button type="button" onClick={() => file.current?.click()} title="Загрузить своё" className="themed-pill aspect-square flex items-center justify-center cursor-pointer"><Ico n="upload" className="text-title-md" /></button>
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => own(e.target.files?.[0])} />
      </Row>
      <button type="button" onClick={() => { addToken({ name: name.trim() || 'Токен', img, size }); setName(''); toast('Токен добавлен на стол'); }} className="themed-btn-primary w-full py-gutter-xs text-label-sm font-bold cursor-pointer">Добавить на стол</button>
    </PanelBox>
  );
}

function FogPanel() {
  const { fogMode, fogR } = vttUi.use();
  return (
    <PanelBox title="Туман войны">
      <div className="grid grid-cols-2 gap-gutter-xs">
        <button type="button" onClick={() => vttUi.set({ fogMode: 'hide' }, true)} className={`${fogMode === 'hide' ? 'themed-btn-primary' : 'themed-pill'} py-1 text-label-sm font-bold cursor-pointer`}>Скрыть</button>
        <button type="button" onClick={() => vttUi.set({ fogMode: 'reveal' }, true)} className={`${fogMode === 'reveal' ? 'themed-btn-primary' : 'themed-pill'} py-1 text-label-sm font-bold cursor-pointer`}>Открыть</button>
      </div>
      <Row label="Размер кисти" value={`${fogR} px`}><input type="range" min={30} max={320} step={10} value={fogR} onChange={(e) => vttUi.set({ fogR: +e.target.value }, true)} /></Row>
      <div className="grid grid-cols-2 gap-gutter-xs">
        <button type="button" onClick={() => setFogAll(true)} className="themed-pill py-1 text-label-sm font-bold cursor-pointer">Закрыть всё</button>
        <button type="button" onClick={() => setFogAll(false)} className="themed-pill py-1 text-label-sm font-bold cursor-pointer">Открыть всё</button>
      </div>
      <p className="themed-muted text-label-sm">Тяните мышью по карте. Для мастера туман полупрозрачный, игроки видят его непроницаемым.</p>
    </PanelBox>
  );
}
