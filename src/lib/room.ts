import { sb } from './supabase';
import { createStore } from './store';
import { profile } from './profile';
import { toast } from './ui';
import { uid } from './util';

export interface Peer { id: string; name: string; role: 'dm' | 'player' }
export interface RoomState { code: string | null; role: 'dm' | 'player' | null; peers: Peer[]; status: 'offline' | 'connecting' | 'online'; transport: 'supabase' | 'local' | null }
export const room = createStore<RoomState>('room', { code: null, role: null, peers: [], status: 'offline', transport: null }, { persist: false });

export const clientId = (() => {
  try { let id = sessionStorage.getItem('kih:cid'); if (!id) { id = uid(); sessionStorage.setItem('kih:cid', id); } return id; } catch { return uid(); }
})();

interface Msg { t: string; p: any; from: string }
type Handler = (p: any, from: string) => void;
const handlers = new Map<string, Handler[]>();
export function onMsg(t: string, fn: Handler) { handlers.set(t, [...(handlers.get(t) ?? []), fn]); }

let sendRaw: (m: Msg) => void = () => {};
let closeFn: () => void = () => {};
export const inRoom = () => room.get().status === 'online';
export const isDM = () => !inRoom() || room.get().role === 'dm';
export function broadcast(t: string, p: any = {}) { if (inRoom()) sendRaw({ t, p, from: clientId }); }

export const genCode = () => 'DND-' + String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
export function normalizeCode(s: string): string | null {
  const d = s.replace(/\D/g, '');
  return /^\d{4,8}$/.test(d) ? 'DND-' + d.padStart(6, '0') : null;
}

const me = () => ({ name: profile.get().nickname || 'Игрок', role: room.get().role ?? 'player' });
let usingSb = false;

function receive(m: Msg) {
  if (!m || m.from === clientId) return;
  if (m.p?.to && m.p.to !== clientId) return;
  if (m.t === 'hello') {
    if (!usingSb) room.set((s) => ({ peers: [...s.peers.filter((x) => x.id !== m.from), { id: m.from, ...m.p.me }] }), true);
    if (!usingSb) sendRaw({ t: 'hi', p: { to: m.from, me: me() }, from: clientId });
  } else if (m.t === 'hi') {
    if (!usingSb) room.set((s) => ({ peers: [...s.peers.filter((x) => x.id !== m.from), { id: m.from, ...m.p.me }] }), true);
  } else if (m.t === 'bye') {
    room.set((s) => ({ peers: s.peers.filter((x) => x.id !== m.from) }), true);
  }
  handlers.get(m.t)?.forEach((h) => h(m.p, m.from));
}

export function leaveRoom() {
  if (room.get().status !== 'offline') sendRaw({ t: 'bye', p: {}, from: clientId });
  closeFn(); closeFn = () => {}; sendRaw = () => {};
  room.set({ code: null, role: null, peers: [], status: 'offline', transport: null }, true);
}

export function joinRoom(code: string, role: 'dm' | 'player') {
  leaveRoom();
  usingSb = !!sb;
  room.set({ code, role, peers: [], status: 'connecting', transport: sb ? 'supabase' : 'local' }, true);
  const announce = () => {
    sendRaw({ t: 'hello', p: { me: me() }, from: clientId });
    if (role === 'player') setTimeout(() => { if (room.get().code === code && !room.get().peers.some((p) => p.role === 'dm')) toast('Мастер пока не в сети — стол обновится, как только он подключится'); }, 3500);
  };
  if (sb) {
    const ch = sb.channel('kih-room-' + code, { config: { broadcast: { self: false }, presence: { key: clientId } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => receive(payload as Msg));
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState() as Record<string, any[]>;
      const peers: Peer[] = Object.entries(st).filter(([k]) => k !== clientId).map(([k, v]) => ({ id: k, name: v[0]?.name ?? 'Игрок', role: v[0]?.role ?? 'player' }));
      room.set({ peers }, true);
    });
    sendRaw = (m) => { void ch.send({ type: 'broadcast', event: 'm', payload: m }); };
    closeFn = () => { void sb!.removeChannel(ch); };
    ch.subscribe(async (s) => {
      if (s === 'SUBSCRIBED') { await ch.track(me()); room.set({ status: 'online' }, true); announce(); }
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { toast('Не удалось подключиться к комнате'); leaveRoom(); }
    });
  } else {
    // локальный режим: BroadcastChannel работает между вкладками одного браузера
    const bc = new BroadcastChannel('kih-room-' + code);
    bc.onmessage = (e) => receive(e.data);
    sendRaw = (m) => bc.postMessage(m);
    closeFn = () => bc.close();
    room.set({ status: 'online' }, true);
    announce();
  }
}
