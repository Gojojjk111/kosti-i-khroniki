import { createStore } from './store';
import { broadcast, clientId, inRoom, isDM, onMsg, room } from './room';
import { importRemoteRef, shareRef } from './media';
import { rolls, type RollEntry } from './rolls';
import { toast } from './ui';
import { uid } from './util';

export type Status = '' | 'wounded' | 'poisoned' | 'concentration' | 'unconscious';
export const STATUSES: { key: Exclude<Status, ''>; label: string; short: string; color: string }[] = [
  { key: 'wounded', label: 'Ранен', short: 'Ранен', color: '#C0392B' },
  { key: 'poisoned', label: 'Отравлен', short: 'Отравлен', color: '#6FA02A' },
  { key: 'concentration', label: 'Концентрация', short: 'Концентр.', color: '#2F7DD1' },
  { key: 'unconscious', label: 'Без сознания', short: 'Без созн.', color: '#7B7B8A' },
];
export const statusOf = (s: Status) => STATUSES.find((x) => x.key === s);

export interface Token { id: string; name: string; img: string | null; size: number; x: number; y: number; status: Status; ownerId: string }
export interface FogOp { k: 'c' | 'all'; x?: number; y?: number; r?: number; m: 0 | 1 }
export interface MapInfo { ref: string | null; w: number; h: number; scale: number; name: string }
export interface Grid { on: boolean; size: number; color: string | null; opacity: number; snap: boolean; cellFt: number }
export interface TableState { map: MapInfo; grid: Grid; tokens: Token[]; fog: FogOp[] }

export const table = createStore<TableState>('table', {
  map: { ref: null, w: 4096, h: 4096, scale: 1, name: '' },
  grid: { on: true, size: 64, color: null, opacity: 0.35, snap: true, cellFt: 5 },
  tokens: [], fog: [],
});
export const view = createStore('view', { x: 60, y: 40, z: 1, fitted: false });
export const viewport = { w: 1200, h: 800 }; // обновляется движком холста

export type Tool = 'cursor' | 'ruler' | 'fog';
export const vttUi = createStore<{ tool: Tool; fogMode: 'hide' | 'reveal'; fogR: number; selected: string | null; panel: null | 'grid' | 'token' | 'fog' | 'room'; miniOpen: boolean }>(
  'vttUi', { tool: 'cursor', fogMode: 'hide', fogR: 90, selected: null, panel: null, miniOpen: true }, { persist: false });

export const canEdit = (t: Token) => isDM() || t.ownerId === clientId;
export const viewCenter = () => { const v = view.get(); return { x: (viewport.w / 2 - v.x) / v.z, y: (viewport.h / 2 - v.y) / v.z }; };

/* ---------- действия (локально + рассылка в комнату) ---------- */
export async function setMap(ref: string, name: string, w: number, h: number) {
  if (!isDM()) { toast('Карту меняет только мастер'); return; }
  table.set({ map: { ref, w, h, scale: 1, name } });
  view.set({ fitted: false }, true);
  if (inRoom()) broadcast('map', { map: { ref: await shareRef(ref), w, h, scale: 1, name } });
}
export function patchMapScale(scale: number) {
  table.set((s) => ({ map: { ...s.map, scale } }));
  broadcast('mapscale', { scale });
}
export function patchGrid(p: Partial<Grid>) {
  table.set((s) => ({ grid: { ...s.grid, ...p } }));
  if (isDM()) broadcast('grid', { grid: table.get().grid });
}
export function upsertToken(t: Token, remote = false) {
  table.set((s) => ({ tokens: s.tokens.some((x) => x.id === t.id) ? s.tokens.map((x) => (x.id === t.id ? t : x)) : [...s.tokens, t] }), true);
  if (!remote) broadcast('token', { token: t });
}
export function removeToken(id: string, remote = false) {
  table.set((s) => ({ tokens: s.tokens.filter((x) => x.id !== id) }), true);
  if (vttUi.get().selected === id) vttUi.set({ selected: null });
  if (!remote) broadcast('tdel', { id });
}
export function moveTokenLive(id: string, x: number, y: number) { broadcast('tmove', { id, x, y }); }
export function addToken(p: { name: string; img: string | null; size?: number; x?: number; y?: number }) {
  const c = viewCenter(), g = table.get().grid.size, size = p.size ?? 1;
  const t: Token = { id: uid(), name: p.name || 'Токен', img: p.img, size, status: '', ownerId: clientId,
    x: Math.round((p.x ?? c.x) / g) * g - (size * g) / 2 + (Math.random() * 2 - 1) * g * 0.6, y: Math.round((p.y ?? c.y) / g) * g - (size * g) / 2 };
  t.x = Math.round(t.x / g) * g; t.y = Math.round(t.y / g) * g;
  upsertToken(t);
  vttUi.set({ selected: t.id }, true);
  return t;
}
export function addFogOps(ops: FogOp[], remote = false) {
  if (!ops.length) return;
  table.set((s) => ({ fog: [...s.fog, ...ops].slice(-6000) }), true);
  if (!remote) broadcast('fog', { ops });
}
export function setFogAll(hidden: boolean) {
  if (!isDM()) return;
  const ops: FogOp[] = hidden ? [{ k: 'all', m: 1 }] : [];
  table.set({ fog: ops }, true);
  broadcast('fogset', { ops });
}

/* ---------- приём сообщений комнаты ---------- */
const sanitizeToken = (t: any): Token => ({ id: String(t.id), name: String(t.name ?? ''), img: typeof t.img === 'string' ? t.img : null, size: Math.min(6, Math.max(1, Number(t.size) || 1)), x: Number(t.x) || 0, y: Number(t.y) || 0, status: STATUSES.some((s) => s.key === t.status) ? t.status : '', ownerId: String(t.ownerId ?? '') });

onMsg('hello', async (_p, from) => {
  if (room.get().role !== 'dm') return;
  const s = table.get();
  broadcast('snapshot', { to: from, map: { ...s.map, ref: s.map.ref ? await shareRef(s.map.ref) : null }, grid: s.grid, tokens: s.tokens, fog: s.fog, rolls: rolls.get().entries.slice(0, 30) });
});
onMsg('snapshot', async (p) => {
  const map = p.map?.ref ? { ...p.map, ref: await importRemoteRef(p.map.ref) } : { ...table.get().map, ref: null };
  table.set({ map, grid: { ...table.get().grid, ...p.grid }, tokens: (p.tokens ?? []).map(sanitizeToken), fog: p.fog ?? [] }, true);
  view.set({ fitted: false }, true);
  if (Array.isArray(p.rolls)) rolls.set((s) => ({ entries: [...p.rolls as RollEntry[], ...s.entries.filter((e) => !(p.rolls as RollEntry[]).some((r) => r.id === e.id))].slice(0, 100) }), true);
  toast('Вы подключились к столу');
});
onMsg('map', async (p) => { table.set({ map: { ...p.map, ref: await importRemoteRef(p.map.ref) } }, true); view.set({ fitted: false }, true); });
onMsg('mapscale', (p) => table.set((s) => ({ map: { ...s.map, scale: Number(p.scale) || 1 } }), true));
onMsg('grid', (p) => table.set((s) => ({ grid: { ...s.grid, ...p.grid } }), true));
onMsg('token', (p) => upsertToken(sanitizeToken(p.token), true));
onMsg('tdel', (p) => removeToken(p.id, true));
onMsg('tmove', (p) => table.set((s) => ({ tokens: s.tokens.map((t) => (t.id === p.id ? { ...t, x: p.x, y: p.y } : t)) }), true));
onMsg('fog', (p) => addFogOps(p.ops, true));
onMsg('fogset', (p) => table.set({ fog: p.ops ?? [] }, true));
