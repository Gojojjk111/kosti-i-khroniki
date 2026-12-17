import { createStore } from './store';
import { uid } from './util';

export type Tab = 'table' | 'sheet' | 'archive' | 'forum' | 'profile';
export const TABS: Tab[] = ['table', 'sheet', 'archive', 'forum', 'profile'];

export const ui = createStore<{ tab: Tab }>('ui', { tab: 'table' }, { persist: false });
const fromHash = (): Tab | null => { const h = location.hash.replace('#', '') as Tab; return TABS.includes(h) ? h : null; };
export function goTab(t: Tab) { ui.set({ tab: t }); if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); window.scrollTo(0, 0); }
export function initTab() {
  try { ui.set({ tab: fromHash() || (localStorage.getItem('kih:lastTab') as Tab) || 'table' }, true); } catch { /* ok */ }
  window.addEventListener('hashchange', () => { const t = fromHash(); if (t) ui.set({ tab: t }); });
  ui.subscribe(() => { try { localStorage.setItem('kih:lastTab', ui.get().tab); } catch { /* ok */ } });
}

/* ---- тосты ---- */
export interface Toast { id: string; text: string }
export const toasts = createStore<{ list: Toast[] }>('toasts', { list: [] }, { persist: false });
export function toast(text: string) {
  const id = uid();
  toasts.set((s) => ({ list: [...s.list, { id, text }].slice(-3) }), true);
  setTimeout(() => toasts.set((s) => ({ list: s.list.filter((t) => t.id !== id) }), true), 3200);
}

/* ---- темы ---- */
export type Theme = 'medieval' | 'cyberpunk' | 'horror';
export function getTheme(): Theme {
  const t = document.documentElement.getAttribute('data-theme') as Theme;
  return t === 'cyberpunk' || t === 'horror' ? t : 'medieval';
}
export const themeStore = createStore<{ theme: Theme }>('theme-ui', { theme: getTheme() }, { persist: false });
export function setTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('vtt_theme', t); } catch { /* ok */ }
  themeStore.set({ theme: t }, true);
}
