import { useRef, useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { Ico } from '../components/ui';
import { character, patchChar } from '../lib/character';
import { ABILITIES, SKILLS, abMod, carryWeight, clampLvl, initiative, normalizeCharacter, profBonus, saveBonus, skillBonus, skillShort, type Ab } from '../lib/dnd';
import { createPost } from '../lib/forum';
import { rollCheck, rollDamage } from '../lib/rolls';
import { goTab, toast } from '../lib/ui';
import { avatarFor, clamp, downloadText, fileToSmallDataURL, safeFileName, sgn, uid } from '../lib/util';

type Tab = 'attacks' | 'spells' | 'inventory' | 'notes';
const TABS: { id: Tab; label: string }[] = [
  { id: 'attacks', label: 'Атаки и оружие' }, { id: 'spells', label: 'Заклинания' }, { id: 'inventory', label: 'Инвентарь и монеты' }, { id: 'notes', label: 'Заметки' },
];

function Num({ value, onChange, min = -999, max = 9999, className = '', title }: { value: number; onChange: (n: number) => void; min?: number; max?: number; className?: string; title?: string }) {
  return <input type="number" title={title} className={`sheet-input ${className}`} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(clamp(parseInt(e.target.value || '0', 10) || 0, min, max))} />;
}

export function SheetScreen() {
  const c = character.use();
  const [tab, setTab] = useState<Tab>('attacks');
  const fileIn = useRef<HTMLInputElement>(null), avaIn = useRef<HTMLInputElement>(null);
  const pb = profBonus(c.level);

  const exportJson = () => { downloadText(`${safeFileName(c.name)}.json`, JSON.stringify({ ...c, _format: 'kosti-i-khroniki/character@1' }, null, 2)); toast('Персонаж сохранён в .JSON'); };
  const importJson = async (f?: File) => {
    if (!f) return;
    try { const ch = normalizeCharacter(JSON.parse(await f.text())); character.replace(ch, false); toast(`Загружен персонаж: ${ch.name}`); }
    catch { toast('Не удалось прочитать файл персонажа'); }
    if (fileIn.current) fileIn.current.value = '';
  };
  const publish = () => {
    createPost({ category: 'chars', title: `${c.name} — ${c.cls || 'Герой'} (${c.level} ур.)`, body: '', character: { ...c } });
    toast('Персонаж опубликован на форуме'); goTab('forum');
  };
  const setAb = (a: Ab, v: number) => patchChar({ abilities: { ...c.abilities, [a]: v } });
  const cycleSkill = (k: string) => patchChar({ skillProf: { ...c.skillProf, [k]: (((c.skillProf[k] || 0) + 1) % 3) as 0 | 1 | 2 } });
  const setDeath = (kind: 'succ' | 'fail', i: number) => { const cur = c.death[kind]; patchChar({ death: { ...c.death, [kind]: cur === i + 1 ? i : i + 1 } }); };
  const dots = (n: number) => [0, 1, 2].map((i) => (i < n ? '●' : '○'));

  return (
    <main className="flex-1 w-full max-w-[1400px] mx-auto p-gutter-lg flex flex-col gap-gutter-md">
      {/* TOP SHEET BAR */}
      <section className="themed-panel p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button type="button" onClick={() => avaIn.current?.click()} title="Сменить аватар" className="shrink-0 cursor-pointer">
            <img src={c.avatar || avatarFor(c.name)} alt={c.name} className="w-16 h-16 rounded object-cover" style={{ border: '2px solid var(--t-accent-2)' }} />
          </button>
          <input ref={avaIn} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) patchChar({ avatar: await fileToSmallDataURL(f, 256) }); }} />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-gutter-md items-center">
            <div><div className="themed-muted text-label-sm">Имя</div><input className="sheet-input themed-font-head text-title-lg font-bold" value={c.name} onChange={(e) => patchChar({ name: e.target.value })} /></div>
            <div><div className="themed-muted text-label-sm">Раса</div><input className="sheet-input text-body-md font-bold" value={c.race} onChange={(e) => patchChar({ race: e.target.value })} /></div>
            <div><div className="themed-muted text-label-sm">Класс</div><input className="sheet-input text-body-md font-bold" value={c.cls} onChange={(e) => patchChar({ cls: e.target.value })} /></div>
            <div><div className="themed-muted text-label-sm">Уровень <span title="Бонус мастерства">(БМ +{pb})</span></div><Num className="themed-font-mono text-title-md font-bold" min={1} max={20} value={c.level} onChange={(n) => patchChar({ level: clampLvl(n) })} /></div>
            <div><div className="themed-muted text-label-sm">Предыстория</div><input className="sheet-input text-body-md font-bold" value={c.background} onChange={(e) => patchChar({ background: e.target.value })} /></div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" onClick={exportJson} className="themed-btn-primary inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs text-label-sm font-bold cursor-pointer"><Ico n="download" className="text-title-md" /><span>Скачать (.JSON)</span></button>
          <button type="button" onClick={() => fileIn.current?.click()} className="themed-pill inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs text-label-sm font-bold cursor-pointer"><Ico n="upload_file" className="text-title-md" /><span>Загрузить файл</span></button>
          <input ref={fileIn} type="file" accept=".json,application/json" hidden onChange={(e) => importJson(e.target.files?.[0])} />
          <button type="button" onClick={publish} className="themed-pill inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs text-label-sm font-bold cursor-pointer"><Ico n="share" className="text-title-md" /><span>Опубликовать на форум</span></button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
        {/* LEFT: ABILITIES */}
        <section aria-label="Характеристики и спасброски" className="lg:col-span-3 flex flex-col gap-gutter-sm">
          {ABILITIES.map((a) => {
            const prof = c.saveProf[a.key], sv = saveBonus(c, a.key), m = abMod(c, a.key);
            return (
              <div key={a.key} className="themed-panel p-gutter-md flex items-center justify-between">
                <div>
                  <div className="text-label-lg font-bold">{a.name}</div>
                  <div className="themed-muted text-label-sm flex items-center gap-1">Значение: <Num className="themed-font-mono font-bold w-9 text-center" min={1} max={30} value={c.abilities[a.key]} onChange={(n) => setAb(a.key, n)} /></div>
                  <div className={`flex items-center gap-1 mt-1 text-label-sm ${prof ? 'font-bold' : ''}`}>
                    <button type="button" title="Владение спасброском" onClick={() => patchChar({ saveProf: { ...c.saveProf, [a.key]: !prof } })} className="cursor-pointer p-0.5 -m-0.5">
                      <span className={`block w-2.5 h-2.5 rounded-full ${prof ? '' : 'border border-current opacity-50'}`} style={prof ? { backgroundColor: 'var(--t-accent)' } : undefined} />
                    </button>
                    <button type="button" title="Бросить спасбросок" onClick={() => rollCheck(`Спас. ${a.short}`, sv)} className="cursor-pointer hover:underline">Спасбросок {sgn(sv)}</button>
                  </div>
                </div>
                <button type="button" title={`Проверка: ${a.name}`} onClick={() => rollCheck(`Проверка ${a.short}`, m)} className="themed-surface-2 px-gutter-md py-gutter-xs text-center cursor-pointer">
                  <span className="themed-font-mono text-headline-md font-bold themed-accent-text">{sgn(m)}</span>
                </button>
              </div>
            );
          })}
        </section>

        {/* CENTER: COMBAT + SKILLS */}
        <section aria-label="Боевые параметры и навыки" className="lg:col-span-4 flex flex-col gap-gutter-md">
          <div className="themed-panel p-gutter-md">
            <div className="grid grid-cols-4 gap-gutter-xs mb-gutter-sm">
              <div className="themed-surface-2 p-gutter-xs text-center"><div className="themed-muted text-label-sm">КД</div><Num className="themed-font-mono text-title-lg font-bold text-center" min={0} max={50} value={c.ac} onChange={(n) => patchChar({ ac: n })} /></div>
              <div className="themed-surface-2 p-gutter-xs text-center">
                <button type="button" onClick={() => rollCheck('Инициатива', initiative(c))} title="Бросить инициативу" className="themed-muted text-label-sm cursor-pointer hover:underline">Иниц.</button>
                <Num className="themed-font-mono text-title-lg font-bold themed-accent-text text-center" min={-20} max={40} value={initiative(c)} onChange={(n) => patchChar({ initMisc: n - abMod(c, 'dex') })} />
              </div>
              <div className="themed-surface-2 p-gutter-xs text-center"><div className="themed-muted text-label-sm">Скорость</div><div className="flex items-center justify-center themed-font-mono text-title-md font-bold"><Num className="text-center w-9" min={0} max={500} value={c.speed} onChange={(n) => patchChar({ speed: n })} /><span className="shrink-0">фт</span></div></div>
              <div className="themed-surface-2 p-gutter-xs text-center"><div className="themed-muted text-label-sm">Кости</div><div className="flex items-center justify-center themed-font-mono text-title-md font-bold"><Num className="text-center w-6" min={0} max={20} value={c.hitDiceLeft} onChange={(n) => patchChar({ hitDiceLeft: n })} /><span>к</span><Num className="text-center w-7" min={2} max={100} value={c.hitDie} onChange={(n) => patchChar({ hitDie: n })} /></div></div>
            </div>
            <div className="grid grid-cols-2 gap-gutter-xs">
              <div className="themed-surface-2 p-gutter-sm">
                <div className="themed-muted text-label-sm">Хиты (Тек / Макс / Врем)</div>
                <div className="themed-font-mono text-title-lg font-bold tabular-nums flex items-center">
                  <Num className="w-9 text-center" min={0} max={9999} value={c.hp.cur} onChange={(n) => patchChar({ hp: { ...c.hp, cur: n } })} />/
                  <Num className="w-9 text-center" min={0} max={9999} value={c.hp.max} onChange={(n) => patchChar({ hp: { ...c.hp, max: n, cur: Math.min(c.hp.cur, n) } })} />
                  <span className="themed-muted text-label-sm flex items-center ml-1">(+<Num className="w-7 text-center" min={0} max={999} value={c.hp.temp} onChange={(n) => patchChar({ hp: { ...c.hp, temp: n } })} />)</span>
                </div>
              </div>
              <div className="themed-surface-2 p-gutter-sm">
                <div className="themed-muted text-label-sm mb-1">Спасброски от смерти</div>
                <div className="flex items-center justify-between text-label-sm">
                  <span className="flex items-center gap-1">Усп: {dots(c.death.succ).map((d, i) => <button key={i} type="button" onClick={() => setDeath('succ', i)} className="cursor-pointer">{d}</button>)}</span>
                  <span className="flex items-center gap-1">Пров: {dots(c.death.fail).map((d, i) => <button key={i} type="button" onClick={() => setDeath('fail', i)} className="cursor-pointer">{d}</button>)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="themed-panel p-gutter-md">
            <div className="flex items-center justify-between mb-gutter-sm pb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>
              <h2 className="themed-font-head text-title-lg font-bold">18 Навыков</h2>
              <span className="themed-muted text-label-sm">● Влад. · ◆ x2 Комп.</span>
            </div>
            <div className="grid grid-cols-1 gap-1 max-h-[420px] overflow-y-auto pr-1 text-body-md">
              {SKILLS.map((s) => {
                const p = c.skillProf[s.key] || 0, b = skillBonus(c, s.key);
                return (
                  <div key={s.key} role="button" tabIndex={0} onClick={() => rollCheck(s.name, b)} onKeyDown={(e) => e.key === 'Enter' && rollCheck(s.name, b)} title="Клик — бросок проверки" className={`themed-pill px-gutter-sm py-1 flex justify-between cursor-pointer ${p ? 'font-bold' : ''}`}>
                    <span>
                      <button type="button" title="Владение: нет → ● → ◆ (компетентность)" onClick={(e) => { e.stopPropagation(); cycleSkill(s.key); }} className="cursor-pointer">{p === 2 ? '◆' : p === 1 ? '●' : '○'}</button>{' '}
                      {s.name} ({skillShort(s.ab)}){p === 2 && <> <span className="themed-accent-text text-label-sm">x2</span></>}
                    </span>
                    <span className={`themed-font-mono ${p ? 'themed-accent-text' : 'font-bold'}`}>{sgn(b)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT: TABS */}
        <section aria-label="Атаки, заклинания, инвентарь и заметки" className="lg:col-span-5 themed-panel p-gutter-md">
          <div role="tablist" className="flex flex-wrap items-center gap-gutter-sm mb-gutter-md pb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className="sheet-tab pb-1 text-label-sm font-bold cursor-pointer border-b-2"
                style={{ borderColor: tab === t.id ? 'var(--t-accent)' : 'transparent', color: tab === t.id ? 'var(--t-accent)' : 'var(--t-muted)' }}>{t.label}</button>
            ))}
          </div>
          {tab === 'attacks' && <Attacks />}
          {tab === 'spells' && <Spells />}
          {tab === 'inventory' && <Inventory />}
          {tab === 'notes' && (
            <div className="flex flex-col gap-gutter-sm">
              <div className="themed-surface-2 p-gutter-sm"><div className="themed-muted text-label-sm font-bold mb-1">Умения и особенности</div><textarea className="sheet-input text-body-md resize-y min-h-[120px]" value={c.features} onChange={(e) => patchChar({ features: e.target.value })} /></div>
              <div className="themed-surface-2 p-gutter-sm"><div className="themed-muted text-label-sm font-bold mb-1">Заметки</div><textarea className="sheet-input text-body-md resize-y min-h-[140px]" value={c.notes} onChange={(e) => patchChar({ notes: e.target.value })} /></div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Attacks() {
  const c = character.use(); const [edit, setEdit] = useState<string | null>(null);
  const upd = (id: string, p: object) => patchChar({ weapons: c.weapons.map((w) => (w.id === id ? { ...w, ...p } : w)) });
  return (
    <div className="flex flex-col gap-gutter-sm">
      {c.weapons.map((w) => (
        <div key={w.id} className="themed-surface-2 p-gutter-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="min-w-0 flex-1">
              <input className="sheet-input font-bold text-body-md" value={w.name} onChange={(e) => upd(w.id, { name: e.target.value })} />
              <input className="sheet-input themed-muted text-label-sm" value={w.info} placeholder="Описание урона" onChange={(e) => upd(w.id, { info: e.target.value })} />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button type="button" onClick={() => rollCheck(w.name.replace(/\s*\(.*\)$/, ''), w.attack)} className="themed-btn-primary px-gutter-sm py-1 text-label-sm font-bold cursor-pointer">Атака {sgn(w.attack)}</button>
              <button type="button" onClick={() => !rollDamage(`Урон: ${w.name.replace(/\s*\(.*\)$/, '')}`, w.damage) && toast('Формат урона: 1к8+4')} className="themed-pill px-gutter-sm py-1 text-label-sm font-bold cursor-pointer">Урон {w.damage}</button>
            </div>
          </div>
          <div className="flex items-center justify-end gap-gutter-xs">
            {edit === w.id && <><label className="text-label-sm themed-muted flex items-center gap-1">Атака <Num className="themed-input w-14 text-center" min={-20} max={40} value={w.attack} onChange={(n) => upd(w.id, { attack: n })} /></label>
              <label className="text-label-sm themed-muted flex items-center gap-1">Урон <input className="themed-input w-20 themed-font-mono" value={w.damage} onChange={(e) => upd(w.id, { damage: e.target.value })} /></label></>}
            <button type="button" title="Править бонус и урон" onClick={() => setEdit(edit === w.id ? null : w.id)} className="themed-pill p-1 cursor-pointer"><Pencil size={14} /></button>
            <button type="button" title="Удалить" onClick={() => patchChar({ weapons: c.weapons.filter((x) => x.id !== w.id) })} className="themed-pill p-1 cursor-pointer"><Trash2 size={14} /></button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => { const id = uid(); patchChar({ weapons: [...c.weapons, { id, name: 'Новое оружие', attack: 0, damage: '1к6', info: '' }] }); setEdit(id); }} className="themed-pill py-gutter-xs text-label-sm font-bold flex items-center justify-center gap-1 cursor-pointer"><Plus size={14} /> Добавить оружие</button>
    </div>
  );
}

function Spells() {
  const c = character.use();
  const setSlot = (level: number, p: object) => patchChar({ slots: c.slots.map((s) => (s.level === level ? { ...s, ...p } : s)) });
  const updSp = (id: string, p: object) => patchChar({ spells: c.spells.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  const nextLvl = Math.min(9, (c.slots.reduce((m, s) => Math.max(m, s.level), 0) || 0) + 1);
  return (
    <div className="flex flex-col gap-gutter-sm">
      {c.slots.map((s) => (
        <div key={s.level} className="themed-surface-2 p-gutter-sm flex items-center justify-between gap-gutter-sm">
          <span className="font-bold text-body-md flex items-center gap-1 whitespace-nowrap">Слоты {s.level} круга (<Num className="w-6 text-center" min={0} max={20} value={s.total} onChange={(n) => setSlot(s.level, { total: n, used: Math.min(s.used, n) })} />)</span>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {Array.from({ length: s.total }, (_, i) => <input key={i} type="checkbox" title="Отмечено — слот потрачен" checked={i < s.used} onChange={() => setSlot(s.level, { used: i < s.used ? i : i + 1 })} />)}
            <button type="button" title="Убрать круг" onClick={() => patchChar({ slots: c.slots.filter((x) => x.level !== s.level) })} className="themed-pill p-1 cursor-pointer"><Trash2 size={12} /></button>
          </div>
        </div>
      ))}
      <div className="flex gap-gutter-xs">
        <button type="button" disabled={c.slots.length >= 9} onClick={() => patchChar({ slots: [...c.slots, { level: nextLvl, total: 1, used: 0 }] })} className="themed-pill flex-1 py-1 text-label-sm font-bold cursor-pointer">+ Круг ячеек</button>
        <button type="button" onClick={() => patchChar({ slots: c.slots.map((s) => ({ ...s, used: 0 })) })} className="themed-pill flex-1 py-1 text-label-sm font-bold cursor-pointer">Долгий отдых</button>
      </div>
      {c.spells.map((s) => (
        <div key={s.id} className="themed-surface-2 p-gutter-sm text-body-md flex items-center gap-gutter-xs">
          <input className="sheet-input font-bold flex-1" value={s.name} onChange={(e) => updSp(s.id, { name: e.target.value })} />
          <span className="themed-muted text-label-sm">·</span>
          <select className="themed-input w-24 py-0.5" value={s.level} onChange={(e) => updSp(s.id, { level: +e.target.value })}>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i === 0 ? 'Заговор' : `${i} круг`}</option>)}</select>
          <input className="sheet-input themed-muted text-label-sm w-28" placeholder="Заметка" value={s.note} onChange={(e) => updSp(s.id, { note: e.target.value })} />
          <button type="button" onClick={() => patchChar({ spells: c.spells.filter((x) => x.id !== s.id) })} className="themed-pill p-1 cursor-pointer"><Trash2 size={12} /></button>
        </div>
      ))}
      <button type="button" onClick={() => patchChar({ spells: [...c.spells, { id: uid(), name: 'Новое заклинание', level: 1, note: '' }] })} className="themed-pill py-gutter-xs text-label-sm font-bold flex items-center justify-center gap-1 cursor-pointer"><Plus size={14} /> Добавить заклинание</button>
    </div>
  );
}

function Inventory() {
  const c = character.use(), w = carryWeight(c), cap = c.abilities.str * 15;
  const upd = (id: string, p: object) => patchChar({ items: c.items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="grid grid-cols-3 gap-gutter-xs text-center">
        {([['gp', 'ЗМ'], ['sp', 'СМ'], ['cp', 'ММ']] as const).map(([k, l]) => (
          <div key={k} className="themed-surface-2 p-gutter-xs"><div className="themed-muted text-label-sm">{l}</div><Num className="themed-font-mono font-bold text-center" min={0} max={1e9} value={c.coins[k]} onChange={(n) => patchChar({ coins: { ...c.coins, [k]: n } })} /></div>
        ))}
      </div>
      {c.items.map((i) => (
        <div key={i.id} className="themed-surface-2 p-gutter-sm text-body-md flex items-center gap-gutter-xs">
          <input className="sheet-input flex-1" value={i.name} onChange={(e) => upd(i.id, { name: e.target.value })} />
          <label className="themed-muted text-label-sm flex items-center">×<Num className="w-8 text-center" min={0} max={9999} value={i.qty} onChange={(n) => upd(i.id, { qty: n })} /></label>
          <label className="themed-muted text-label-sm flex items-center"><input type="number" step="0.5" min={0} className="sheet-input w-11 text-center" value={i.weight} onChange={(e) => upd(i.id, { weight: Math.max(0, parseFloat(e.target.value) || 0) })} />фнт</label>
          <button type="button" onClick={() => patchChar({ items: c.items.filter((x) => x.id !== i.id) })} className="themed-pill p-1 cursor-pointer"><Trash2 size={12} /></button>
        </div>
      ))}
      <button type="button" onClick={() => patchChar({ items: [...c.items, { id: uid(), name: 'Новый предмет', qty: 1, weight: 0 }] })} className="themed-pill py-gutter-xs text-label-sm font-bold flex items-center justify-center gap-1 cursor-pointer"><Plus size={14} /> Добавить предмет</button>
      <div className="themed-muted text-label-sm text-right">Вес: <span className="themed-font-mono font-bold" style={{ color: w > cap ? 'var(--t-accent)' : undefined }}>{Math.round(w * 10) / 10}</span> / {cap} фнт (СИЛ × 15)</div>
    </div>
  );
}
