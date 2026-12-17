import { useEffect, useRef, useState } from 'react';
import { Ico } from '../components/ui';
import { table, view, vttUi } from '../lib/table';
import { DiceTray } from './DiceTray';
import { VttEngine, setEngine, vttEngine, type RulerInfo } from './engine';
import { MiniSheet } from './MiniSheet';
import { RoomWidget } from './RoomWidget';
import { ToolDock } from './ToolDock';
import { TokenInspector } from './TokenInspector';
import { goTab } from '../lib/ui';

export function VttScreen({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ruler, setRuler] = useState<RulerInfo | null>(null);
  const { map } = table.use(), { z } = view.use(), { tool } = vttUi.use();
  useEffect(() => {
    const e = new VttEngine(ref.current!, setRuler); setEngine(e);
    return () => { e.destroy(); setEngine(null); };
  }, []);
  return (
    <main hidden={!active} className="relative flex-1 min-h-[calc(100vh-60px)] w-full overflow-hidden select-none">
      <div id="vtt-canvas" className="absolute inset-0 bg-background" style={{ backgroundColor: 'var(--t-bg)' }}>
        <canvas ref={ref} className="absolute inset-0 touch-none" />
        <div className="vtt-vignette absolute inset-0 pointer-events-none" />
        {tool === 'ruler' && ruler && (
          <div className="absolute z-20 px-gutter-sm py-gutter-xs themed-panel themed-font-mono text-label-sm font-bold pointer-events-none shadow-xl whitespace-nowrap" style={{ left: ruler.sx + 14, top: ruler.sy - 38, backgroundColor: 'var(--t-header)', color: 'var(--t-text-inv)' }}>{ruler.text}</div>
        )}
        {!map.ref && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="themed-panel p-gutter-lg max-w-sm text-center pointer-events-auto">
              <Ico n="map" className="text-display-lg themed-accent2-text" />
              <h2 className="themed-font-head text-title-lg font-bold mb-1">Карта не выбрана</h2>
              <p className="themed-muted text-body-md mb-gutter-sm">Загрузите карту с компьютера (кнопка сетки слева) или выберите её в архиве.</p>
              <button type="button" onClick={() => goTab('archive')} className="themed-btn-primary px-gutter-md py-gutter-xs text-label-sm font-bold cursor-pointer">Открыть Архив медиа</button>
            </div>
          </div>
        )}
      </div>

      <RoomWidget />
      <ToolDock />
      <TokenInspector />
      <MiniSheet />
      <DiceTray />

      <div className="absolute left-1/2 -translate-x-1/2 bottom-gutter-md z-20 themed-panel px-gutter-xs py-gutter-xs flex items-center gap-gutter-xs">
        <button type="button" title="Отдалить" onClick={() => vttEngine?.zoomAt(1 / 1.25)} className="themed-pill w-8 h-8 font-bold cursor-pointer">−</button>
        <span className="themed-font-mono text-label-sm font-bold w-12 text-center tabular-nums">{Math.round(z * 100)}%</span>
        <button type="button" title="Приблизить" onClick={() => vttEngine?.zoomAt(1.25)} className="themed-pill w-8 h-8 font-bold cursor-pointer">+</button>
        <button type="button" title="Вписать карту" onClick={() => vttEngine?.fit()} className="themed-pill w-8 h-8 flex items-center justify-center cursor-pointer"><Ico n="fit_screen" className="text-title-md" /></button>
      </div>
    </main>
  );
}
