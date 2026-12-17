import { createStore } from './store';
import { character } from './character';
import { profile } from './profile';
import { broadcast, onMsg } from './room';
import { parseDice } from './dnd';
import { sgn as sg, uid } from './util';

export type RollMode = 'normal' | 'adv' | 'dis';
export interface RollEntry { id: string; who: string; label: string; detail: string; total: number; crit: 'ok' | 'fail' | null; ts: number }
export const rolls = createStore<{ entries: RollEntry[]; mode: RollMode }>('rolls', { entries: [], mode: 'normal' });

export const setRollMode = (mode: RollMode) => rolls.set({ mode }, true);
const who = () => character.get().name || profile.get().nickname;
const rnd = (n: number) => Math.floor(Math.random() * n) + 1;

export function pushRoll(e: RollEntry, remote = false) {
  rolls.set((s) => ({ entries: [e, ...s.entries].slice(0, 100) }), true);
  if (!remote) broadcast('roll', e);
}
onMsg('roll', (e: RollEntry) => pushRoll(e, true));

const modStr = (m: number) => (m === 0 ? '' : sg(m));

/** Проверка d20 с учётом тумблера «Преимущество / Помеха». */
export function rollCheck(label: string, modifier: number, mode: RollMode = rolls.get().mode) {
  const a = rnd(20), b = rnd(20);
  const kept = mode === 'adv' ? Math.max(a, b) : mode === 'dis' ? Math.min(a, b) : a;
  const detail = mode === 'normal' ? `1к20${modStr(modifier)}` : `${mode === 'adv' ? 'Преим' : 'Помеха'}: ${a},${b}${modStr(modifier)}`;
  pushRoll({ id: uid(), who: who(), label, detail, total: kept + modifier, crit: kept === 20 ? 'ok' : kept === 1 ? 'fail' : null, ts: Date.now() });
}

export function rollDie(sides: number) {
  if (sides === 20) return rollCheck('d20', 0);
  pushRoll({ id: uid(), who: who(), label: `d${sides}`, detail: `1к${sides}`, total: rnd(sides), crit: null, ts: Date.now() });
}

export function rollDamage(label: string, expr: string) {
  const d = parseDice(expr);
  if (!d) return false;
  const parts = Array.from({ length: d.n }, () => rnd(d.sides));
  pushRoll({ id: uid(), who: who(), label, detail: `${d.n}к${d.sides}${modStr(d.bonus)}: ${parts.join('+')}`, total: parts.reduce((a, b) => a + b, 0) + d.bonus, crit: null, ts: Date.now() });
  return true;
}
