import { Ico } from '../components/ui';
import { character, patchChar } from '../lib/character';
import { ABILITIES, SKILLS, abMod, initiative, saveBonus, skillBonus } from '../lib/dnd';
import { rollCheck, rollDamage } from '../lib/rolls';
import { goTab } from '../lib/ui';
import { vttUi } from '../lib/table';
import { avatarFor, clamp, sgn } from '../lib/util';

export function MiniSheet() {
  const c = character.use(), { miniOpen } = vttUi.use();
  const hpPct = c.hp.max > 0 ? Math.round((c.hp.cur / c.hp.max) * 100) : 0;
  const adjust = (d: number) => patchChar({ hp: { ...c.hp, cur: clamp(c.hp.cur + d, 0, c.hp.max) } });
  const profSkills = SKILLS.filter((s) => c.skillProf[s.key] > 0);
  const avatar = c.avatar || avatarFor(c.name);
  return (
    <div className="absolute right-0 top-20 z-20 flex items-start">
      <button type="button" onClick={() => vttUi.set({ miniOpen: !miniOpen }, true)} title="Свернуть или развернуть карточку" className="themed-panel px-gutter-sm py-gutter-md flex flex-col items-center gap-1 cursor-pointer mr-[-1px]">
        <img src={avatar} alt={c.name} className="w-8 h-8 rounded-full object-cover" style={{ border: '2px solid var(--t-accent-2)' }} />
        <Ico n={miniOpen ? 'chevron_right' : 'chevron_left'} className="text-title-md themed-accent2-text" />
      </button>
      {miniOpen && (
        <aside className="themed-panel animate-drawer w-72 p-gutter-md mr-gutter-md max-h-[calc(100vh-380px)] min-h-[260px] overflow-y-auto">
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm mb-gutter-sm" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>
            <div className="min-w-0">
              <h2 className="themed-font-head text-title-md font-bold truncate">{c.name}</h2>
              <p className="themed-muted text-label-sm">{c.cls} · {c.level} ур.</p>
            </div>
            <div className="themed-surface-2 px-gutter-sm py-1 text-center shrink-0">
              <div className="themed-muted text-label-sm">КД</div>
              <div className="themed-font-mono text-title-lg font-bold tabular-nums">{c.ac}</div>
            </div>
          </div>

          <div className="themed-surface-2 p-gutter-sm mb-gutter-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-label-sm font-bold">Хиты (HP){c.hp.temp > 0 && <span className="themed-muted font-normal"> +{c.hp.temp} врем.</span>}</span>
              <span className="themed-font-mono text-label-lg font-bold tabular-nums">{c.hp.cur} / {c.hp.max}</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden mb-gutter-xs" style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}>
              <div className="h-full" style={{ width: `${hpPct}%`, backgroundColor: 'var(--t-accent)', transition: 'width .28s cubic-bezier(.2,0,0,1)' }} />
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" onClick={() => adjust(-1)} className="themed-pill flex-1 py-1 text-label-sm font-bold cursor-pointer">-1</button>
              <button type="button" onClick={() => adjust(1)} className="themed-pill flex-1 py-1 text-label-sm font-bold cursor-pointer">+1</button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-gutter-xs mb-gutter-sm">
            {ABILITIES.map((a) => {
              const b = saveBonus(c, a.key);
              return (
                <button key={a.key} type="button" title={`Спасбросок: ${a.name}`} onClick={() => rollCheck(`Спас. ${a.short}`, b)} className="themed-pill px-gutter-xs py-1 flex justify-between text-label-sm cursor-pointer">
                  <span>{a.short}</span><span className="themed-font-mono font-bold">{sgn(b)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            {c.weapons.map((w) => (
              <div key={w.id} className="flex gap-gutter-xs">
                <button type="button" onClick={() => rollCheck(w.name.replace(/\s*\(.*\)$/, ''), w.attack)} className="themed-pill flex-1 min-w-0 px-gutter-sm py-1 flex items-center justify-between gap-1 text-label-sm font-bold cursor-pointer">
                  <span className="truncate">{w.name.replace(/\s*\(.*\)$/, '')}</span><span className="themed-font-mono shrink-0">1к20{sgn(w.attack)}</span>
                </button>
                <button type="button" title="Бросок урона" onClick={() => rollDamage(`Урон: ${w.name.replace(/\s*\(.*\)$/, '')}`, w.damage)} className="themed-pill px-gutter-xs py-1 text-label-sm font-bold themed-font-mono cursor-pointer">{w.damage}</button>
              </div>
            ))}
            <button type="button" onClick={() => rollCheck('Инициатива', initiative(c))} className="themed-pill px-gutter-sm py-1 flex items-center justify-between text-label-sm font-bold cursor-pointer">
              <span>Инициатива</span><span className="themed-font-mono">1к20{sgn(initiative(c))}</span>
            </button>
            {profSkills.map((s) => {
              const b = skillBonus(c, s.key);
              return (
                <button key={s.key} type="button" onClick={() => rollCheck(s.name, b)} className="themed-pill px-gutter-sm py-1 flex items-center justify-between text-label-sm font-bold cursor-pointer">
                  <span>{s.name}{c.skillProf[s.key] === 2 && <span className="themed-accent-text"> x2</span>}</span><span className="themed-font-mono">1к20{sgn(b)}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => goTab('sheet')} className="themed-muted text-label-sm font-bold mt-gutter-sm underline cursor-pointer">Открыть полный лист →</button>
        </aside>
      )}
    </div>
  );
}
void abMod;
