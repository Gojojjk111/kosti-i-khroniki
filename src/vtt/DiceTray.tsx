import { rolls, rollDie, setRollMode, type RollMode } from '../lib/rolls';

const MODES: { id: RollMode; label: string }[] = [{ id: 'normal', label: 'Обычный' }, { id: 'adv', label: 'Преим.' }, { id: 'dis', label: 'Помеха' }];
const DICE = [4, 6, 8, 10, 12, 20, 100];

export function DiceTray() {
  const { entries, mode } = rolls.use();
  return (
    <section aria-label="Лоток костей и лента бросков" className="absolute bottom-gutter-md right-gutter-md z-20 flex flex-col items-end gap-gutter-sm w-96 max-w-[calc(100%-2rem)]">
      <div className="themed-panel p-gutter-sm w-full">
        <div className="flex items-center justify-between px-gutter-xs pb-gutter-xs mb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>
          <span className="themed-muted text-label-sm uppercase tracking-wider font-bold">Лог бросков комнаты</span>
          <div className="inline-flex items-center gap-1">
            {MODES.map((m) => (
              <button key={m.id} type="button" onClick={() => setRollMode(m.id)} title={m.id === 'normal' ? '' : 'Применяется к броскам d20'}
                className={`px-1.5 py-0.5 rounded text-label-sm font-bold cursor-pointer ${mode === m.id ? '' : 'themed-muted'}`}
                style={mode === m.id ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : { backgroundColor: 'transparent' }}>{m.label}</button>
            ))}
          </div>
        </div>
        <ul className="flex flex-col gap-1 max-h-28 overflow-y-auto px-gutter-xs text-body-md">
          {entries.length === 0 && <li className="themed-muted text-label-sm py-1">Бросков пока нет — нажмите на кость.</li>}
          {entries.map((e) => (
            <li key={e.id} className="flex items-center justify-between animate-dice-pop rounded px-1"
              style={e.crit ? { backgroundColor: `color-mix(in srgb, var(${e.crit === 'ok' ? '--t-crit-ok' : '--t-crit-fail'}) 16%, transparent)`, boxShadow: `inset 2px 0 0 var(${e.crit === 'ok' ? '--t-crit-ok' : '--t-crit-fail'})` } : undefined}>
              <span className="min-w-0 truncate">{e.who}: {e.label} <span className="themed-muted themed-font-mono text-label-sm">({e.detail})</span></span>
              <span className="flex items-center gap-1 shrink-0">
                {e.crit && <span className={`text-label-sm font-bold ${e.crit === 'ok' ? 'token-crit-ok' : 'token-crit-fail'}`}>{e.crit === 'ok' ? 'Крит!' : 'Провал'}</span>}
                <span className={`themed-font-mono font-bold tabular-nums ${e.crit === 'ok' ? 'token-crit-ok' : e.crit === 'fail' ? 'token-crit-fail' : ''}`}>{e.total}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="themed-panel p-gutter-sm w-full">
        <div className="grid grid-cols-7 gap-gutter-xs">
          {DICE.map((d) => (
            <button key={d} type="button" onClick={() => rollDie(d)} className={`${d === 20 ? 'themed-btn-primary' : 'themed-pill'} py-1 flex flex-col items-center cursor-pointer`}>
              <span className="themed-font-mono text-label-sm font-bold">d{d}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
