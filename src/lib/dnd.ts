import { uid } from './util';

export type Ab = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export const ABILITIES: { key: Ab; name: string; short: string }[] = [
  { key: 'str', name: 'Сила', short: 'СИЛ' },
  { key: 'dex', name: 'Ловкость', short: 'ЛОВ' },
  { key: 'con', name: 'Телосложение', short: 'ТЕЛ' },
  { key: 'int', name: 'Интеллект', short: 'ИНТ' },
  { key: 'wis', name: 'Мудрость', short: 'МДР' },
  { key: 'cha', name: 'Харизма', short: 'ХАР' },
];
const SHORT_GEN: Record<Ab, string> = { str: 'Сил', dex: 'Лов', con: 'Тел', int: 'Инт', wis: 'Мдр', cha: 'Хар' };

export const SKILLS: { key: string; name: string; ab: Ab }[] = [
  { key: 'acrobatics', name: 'Акробатика', ab: 'dex' },
  { key: 'investigation', name: 'Анализ', ab: 'int' },
  { key: 'athletics', name: 'Атлетика', ab: 'str' },
  { key: 'perception', name: 'Восприятие', ab: 'wis' },
  { key: 'survival', name: 'Выживание', ab: 'wis' },
  { key: 'performance', name: 'Выступление', ab: 'cha' },
  { key: 'intimidation', name: 'Запугивание', ab: 'cha' },
  { key: 'history', name: 'История', ab: 'int' },
  { key: 'sleight', name: 'Ловкость рук', ab: 'dex' },
  { key: 'arcana', name: 'Магия', ab: 'int' },
  { key: 'medicine', name: 'Медицина', ab: 'wis' },
  { key: 'deception', name: 'Обман', ab: 'cha' },
  { key: 'nature', name: 'Природа', ab: 'int' },
  { key: 'insight', name: 'Проницательность', ab: 'wis' },
  { key: 'religion', name: 'Религия', ab: 'int' },
  { key: 'stealth', name: 'Скрытность', ab: 'dex' },
  { key: 'persuasion', name: 'Убеждение', ab: 'cha' },
  { key: 'animal', name: 'Уход за животными', ab: 'wis' },
];
export const skillShort = (ab: Ab) => SHORT_GEN[ab];

export interface Weapon { id: string; name: string; attack: number; damage: string; info: string }
export interface SpellSlot { level: number; total: number; used: number }
export interface Spell { id: string; name: string; level: number; note: string }
export interface Item { id: string; name: string; qty: number; weight: number }

export interface Character {
  id: string; name: string; race: string; cls: string; background: string; level: number; avatar: string | null;
  abilities: Record<Ab, number>;
  saveProf: Record<Ab, boolean>;
  skillProf: Record<string, 0 | 1 | 2>;
  ac: number; initMisc: number; speed: number;
  hitDie: number; hitDiceLeft: number;
  hp: { cur: number; max: number; temp: number };
  death: { succ: number; fail: number };
  weapons: Weapon[]; slots: SpellSlot[]; spells: Spell[];
  coins: { gp: number; sp: number; cp: number }; items: Item[];
  features: string; notes: string;
}

export const mod = (v: number) => Math.floor((v - 10) / 2);
export const profBonus = (lvl: number) => Math.ceil(clampLvl(lvl) / 4) + 1;
export const clampLvl = (l: number) => Math.min(20, Math.max(1, Math.round(l || 1)));
export const abMod = (c: Character, a: Ab) => mod(c.abilities[a]);
export const saveBonus = (c: Character, a: Ab) => abMod(c, a) + (c.saveProf[a] ? profBonus(c.level) : 0);
export const skillBonus = (c: Character, key: string) => {
  const s = SKILLS.find((x) => x.key === key)!;
  return abMod(c, s.ab) + (c.skillProf[key] || 0) * profBonus(c.level);
};
export const initiative = (c: Character) => abMod(c, 'dex') + (c.initMisc || 0);
export const carryWeight = (c: Character) => c.items.reduce((a, i) => a + (Number(i.weight) || 0) * (Number(i.qty) || 0), 0);

/** «1к8+4», «2d6-1», «к20» → { n, sides, bonus } */
export function parseDice(expr: string): { n: number; sides: number; bonus: number } | null {
  const m = expr.replace(/\s+/g, '').toLowerCase().match(/^(\d*)[кd](\d+)([+-]\d+)?$/);
  if (!m) return null;
  return { n: Math.max(1, parseInt(m[1] || '1', 10)), sides: parseInt(m[2], 10), bonus: m[3] ? parseInt(m[3], 10) : 0 };
}

export function defaultCharacter(): Character {
  const skillProf: Record<string, 0 | 1 | 2> = {};
  SKILLS.forEach((s) => (skillProf[s.key] = 0));
  Object.assign(skillProf, { athletics: 2, persuasion: 2, perception: 1, intimidation: 1, insight: 1, religion: 1 });
  return {
    id: uid(), name: 'Аларик фон Равен', race: 'Полуэльф', cls: 'Паладин', background: 'Благородный', level: 5, avatar: null,
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 12, cha: 16 },
    saveProf: { str: false, dex: false, con: false, int: false, wis: true, cha: true },
    skillProf, ac: 18, initMisc: 0, speed: 30, hitDie: 10, hitDiceLeft: 5,
    hp: { cur: 38, max: 44, temp: 5 }, death: { succ: 2, fail: 0 },
    weapons: [
      { id: uid(), name: 'Длинный меч +1 (Вороново перо)', attack: 7, damage: '1к8+4', info: '1к8 + 4 рубящего · Универсальное' },
      { id: uid(), name: 'Метательный дротик (x4)', attack: 6, damage: '1к6+3', info: '1к6 + 3 колющего · 30/120 фт' },
    ],
    slots: [{ level: 1, total: 4, used: 1 }, { level: 2, total: 2, used: 0 }],
    spells: [
      { id: uid(), name: 'Благословение', level: 1, note: 'Концентрация' },
      { id: uid(), name: 'Туманный шаг', level: 2, note: 'Бонусное действие' },
    ],
    coins: { gp: 142, sp: 38, cp: 95 },
    items: [
      { id: uid(), name: 'Латный нагрудник + Щит', qty: 1, weight: 46 },
      { id: uid(), name: 'Зелье лечения', qty: 2, weight: 0.5 },
    ],
    features: 'Божественное чувство\nНаложение рук\nБоевой стиль: Дуэлянт\nБожественная кара\nДополнительная атака',
    notes: 'Разыскиваю следы культа Пепельного Ордена в окрестностях Старой Таверны.',
  };
}

const num = (v: unknown, d: number, lo = -1e6, hi = 1e6) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);

/** Безопасно приводит произвольный JSON (импорт / пост форума) к структуре листа. */
export function normalizeCharacter(raw: any): Character {
  const d = defaultCharacter();
  if (!raw || typeof raw !== 'object') throw new Error('Некорректный файл персонажа');
  const c: Character = { ...d, id: uid() };
  c.name = str(raw.name, d.name) || 'Безымянный герой'; c.race = str(raw.race); c.cls = str(raw.cls); c.background = str(raw.background);
  c.level = clampLvl(num(raw.level, 1)); c.avatar = typeof raw.avatar === 'string' ? raw.avatar : null;
  (Object.keys(d.abilities) as Ab[]).forEach((a) => {
    c.abilities[a] = num(raw.abilities?.[a], 10, 1, 30);
    c.saveProf[a] = !!raw.saveProf?.[a];
  });
  SKILLS.forEach((s) => { const v = raw.skillProf?.[s.key]; c.skillProf[s.key] = v === 2 ? 2 : v === 1 ? 1 : 0; });
  c.ac = num(raw.ac, 10, 0, 50); c.initMisc = num(raw.initMisc, 0, -20, 20); c.speed = num(raw.speed, 30, 0, 500);
  c.hitDie = num(raw.hitDie, 8, 2, 100); c.hitDiceLeft = num(raw.hitDiceLeft, c.level, 0, 20);
  const max = num(raw.hp?.max, 10, 0, 9999);
  c.hp = { max, cur: num(raw.hp?.cur, max, 0, 9999), temp: num(raw.hp?.temp, 0, 0, 9999) };
  c.death = { succ: num(raw.death?.succ, 0, 0, 3), fail: num(raw.death?.fail, 0, 0, 3) };
  c.weapons = (Array.isArray(raw.weapons) ? raw.weapons : []).slice(0, 40).map((w: any) => ({ id: uid(), name: str(w?.name), attack: num(w?.attack, 0, -20, 40), damage: str(w?.damage, '1к6'), info: str(w?.info) }));
  c.slots = (Array.isArray(raw.slots) ? raw.slots : []).slice(0, 9).map((s: any, i: number) => ({ level: num(s?.level, i + 1, 1, 9), total: num(s?.total, 0, 0, 20), used: num(s?.used, 0, 0, 20) }));
  c.spells = (Array.isArray(raw.spells) ? raw.spells : []).slice(0, 200).map((s: any) => ({ id: uid(), name: str(s?.name), level: num(s?.level, 0, 0, 9), note: str(s?.note) }));
  c.coins = { gp: num(raw.coins?.gp, 0, 0, 1e9), sp: num(raw.coins?.sp, 0, 0, 1e9), cp: num(raw.coins?.cp, 0, 0, 1e9) };
  c.items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 300).map((i: any) => ({ id: uid(), name: str(i?.name), qty: num(i?.qty, 1, 0, 9999), weight: num(i?.weight, 0, 0, 9999) }));
  c.features = str(raw.features); c.notes = str(raw.notes);
  return c;
}
