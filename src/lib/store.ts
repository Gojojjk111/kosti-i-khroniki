import { useSyncExternalStore } from 'react';

const PREFIX = 'kih:';
export type ChangeHook = (key: string, value: unknown) => void;
export const changeHooks: ChangeHook[] = [];

export interface Store<T> {
  key: string;
  cloud: boolean;
  get(): T;
  set(u: Partial<T> | ((s: T) => Partial<T>), silent?: boolean): void;
  replace(v: T, silent?: boolean): void;
  subscribe(l: () => void): () => void;
  use(): T;
  flush(): void;
}
export const registry = new Map<string, Store<any>>();

/** Мини-стор с сохранением в localStorage (fallback-режим) и хуками для облачной синхронизации. */
export function createStore<T extends object>(key: string, initial: T, opts: { persist?: boolean; cloud?: boolean } = {}): Store<T> {
  const persistOn = opts.persist !== false;
  let state: T = initial;
  if (persistOn) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw) state = { ...initial, ...JSON.parse(raw) };
    } catch { /* повреждённые данные — стартуем с нуля */ }
  }
  const listeners = new Set<() => void>();
  let timer: number | undefined;
  const write = () => {
    if (!persistOn) return;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(state)); }
    catch { console.warn('[store] localStorage переполнен для', key); }
  };
  const persist = () => { if (!persistOn) return; clearTimeout(timer); timer = window.setTimeout(write, 250); };
  const emit = () => listeners.forEach((l) => l());
  const api: Store<T> = {
    key, cloud: !!opts.cloud,
    get: () => state,
    set(u, silent = false) {
      const next = typeof u === 'function' ? (u as (s: T) => Partial<T>)(state) : u;
      state = { ...state, ...next };
      persist(); emit();
      if (!silent) changeHooks.forEach((h) => h(key, state));
    },
    replace(v, silent = true) {
      state = v; persist(); emit();
      if (!silent) changeHooks.forEach((h) => h(key, state));
    },
    subscribe(l) { listeners.add(l); return () => { listeners.delete(l); }; },
    use() { return useSyncExternalStore(api.subscribe, api.get); },
    flush() { clearTimeout(timer); write(); },
  };
  registry.set(key, api);
  return api;
}

if (typeof window !== 'undefined') {
  const flushAll = () => registry.forEach((s) => s.flush());
  window.addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
}
