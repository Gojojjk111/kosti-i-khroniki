import { broadcast, canEditFog } from './perm';
import { resolveRef } from '../lib/media';
import { themeStore } from '../lib/ui';
import { addFogOps as _unused, canEdit, moveTokenLive, removeToken, statusOf, table, upsertToken, view, viewport, vttUi, type FogOp, type Token } from '../lib/table';
import { loadImage, plural, clamp } from '../lib/util';

void _unused;
const FOG = '10,10,12';

interface Theme { accent: string; accent2: string; header: string; textInv: string; border: string; grid: string; surface2: string; bg: string; body: string; mono: string }
const readTheme = (): Theme => {
  const cs = getComputedStyle(document.documentElement), v = (n: string) => cs.getPropertyValue(n).trim();
  return { accent: v('--t-accent'), accent2: v('--t-accent-2'), header: v('--t-header'), textInv: v('--t-text-inv'), border: v('--t-border'), grid: v('--t-grid-line'), surface2: v('--t-surface-2'), bg: v('--t-bg'), body: v('--t-font-body') || 'serif', mono: v('--t-font-mono') || 'monospace' };
};

export interface RulerInfo { sx: number; sy: number; text: string }

export class VttEngine {
  private ctx: CanvasRenderingContext2D;
  private dpr = 1; private w = 0; private h = 0;
  private theme = readTheme();
  private imgs = new Map<string, HTMLImageElement | null>();
  private mapImg: HTMLImageElement | null = null; private mapRefLoaded: string | null = null;
  private fogCv = document.createElement('canvas'); private fogRes = 1; private fogKey = ''; private fogApplied = 0; private fogFirst: FogOp | undefined;
  private space = false; private pan: { sx: number; sy: number; vx: number; vy: number } | null = null;
  private drag: { id: string; ox: number; oy: number; x: number; y: number; moved: boolean; last: number } | null = null;
  private painting = false; private lastFog: { x: number; y: number } | null = null; private pendingFog: FogOp[] = []; private fogTimer = 0;
  private ruler: { a: { x: number; y: number } | null; b: { x: number; y: number } | null; frozen: boolean } = { a: null, b: null, frozen: false };
  private mouse: { sx: number; sy: number } | null = null; private hoverTok = false;
  private dirty = true; private raf = 0; private ro: ResizeObserver; private offs: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, private onRuler: (i: RulerInfo | null) => void) {
    this.ctx = canvas.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement!);
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window | Document, e: string, f: (ev: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(e, f, o); this.offs.push(() => t.removeEventListener(e, f, o)); };
    on(canvas, 'pointerdown', (e) => this.down(e)); on(canvas, 'pointermove', (e) => this.move(e)); on(canvas, 'pointerup', (e) => this.up(e)); on(canvas, 'pointercancel', (e) => this.up(e));
    on(canvas, 'pointerleave', () => { this.mouse = null; this.emitRuler(); this.dirty = true; });
    on(canvas, 'wheel', (e) => this.wheel(e), { passive: false }); on(canvas, 'contextmenu', (e) => e.preventDefault());
    on(window, 'keydown', (e) => this.key(e, true)); on(window, 'keyup', (e) => this.key(e, false));
    this.offs.push(table.subscribe(() => (this.dirty = true)), view.subscribe(() => (this.dirty = true)), vttUi.subscribe(() => { this.dirty = true; if (vttUi.get().tool !== 'ruler') this.clearRuler(); }),
      themeStore.subscribe(() => requestAnimationFrame(() => { this.theme = readTheme(); this.dirty = true; })));
    this.resize();
    const loop = () => { this.raf = requestAnimationFrame(loop); if (this.dirty) { this.dirty = false; this.draw(); } };
    loop();
  }
  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.offs.forEach((f) => f()); clearTimeout(this.fogTimer); }

  private resize() {
    const p = this.canvas.parentElement!; this.dpr = window.devicePixelRatio || 1;
    this.w = p.clientWidth; this.h = p.clientHeight; viewport.w = this.w; viewport.h = this.h;
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr)); this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
    this.canvas.style.width = this.w + 'px'; this.canvas.style.height = this.h + 'px';
    this.dirty = true;
  }

  /* ---------- вид ---------- */
  private mapDims() { const m = table.get().map; return { w: m.w * m.scale, h: m.h * m.scale }; }
  fit() {
    const { w, h } = this.mapDims(); if (!this.w || !this.h) return;
    const z = clamp(Math.min(this.w / w, this.h / h) * 0.92, 0.08, 4);
    view.set({ x: (this.w - w * z) / 2, y: (this.h - h * z) / 2, z, fitted: true }, true);
  }
  zoomAt(factor: number, sx = this.w / 2, sy = this.h / 2) {
    const v = view.get(), z = clamp(v.z * factor, 0.08, 6), wx = (sx - v.x) / v.z, wy = (sy - v.y) / v.z;
    view.set({ z, x: sx - wx * z, y: sy - wy * z }, true);
  }
  private toWorld(sx: number, sy: number) { const v = view.get(); return { x: (sx - v.x) / v.z, y: (sy - v.y) / v.z }; }
  private pos(e: PointerEvent | WheelEvent) { const r = this.canvas.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; }

  /* ---------- ввод ---------- */
  private tokenAt(wx: number, wy: number): Token | null {
    const g = table.get().grid.size, ts = table.get().tokens;
    for (let i = ts.length - 1; i >= 0; i--) {
      const t = ts[i], r = (t.size * g) / 2, cx = t.x + r, cy = t.y + r;
      if ((wx - cx) ** 2 + (wy - cy) ** 2 <= r * r) return t;
    }
    return null;
  }
  private down(e: PointerEvent) {
    const { sx, sy } = this.pos(e), w = this.toWorld(sx, sy), ui = vttUi.get();
    this.canvas.setPointerCapture(e.pointerId);
    if (e.button === 2 || e.button === 1 || (e.button === 0 && this.space)) { const v = view.get(); this.pan = { sx, sy, vx: v.x, vy: v.y }; this.cursor(); return; }
    if (e.button !== 0) return;
    if (ui.tool === 'cursor') {
      const t = this.tokenAt(w.x, w.y);
      vttUi.set({ selected: t?.id ?? null }, true);
      if (t && canEdit(t)) this.drag = { id: t.id, ox: w.x - t.x, oy: w.y - t.y, x: t.x, y: t.y, moved: false, last: 0 };
      else if (!t) vttUi.set({ panel: ui.panel === 'room' ? ui.panel : null }, true);
    } else if (ui.tool === 'ruler') {
      const r = this.ruler;
      if (!r.a || r.frozen) this.ruler = { a: w, b: w, frozen: false };
      else { this.ruler.b = w; this.ruler.frozen = true; }
      this.emitRuler(); this.dirty = true;
    } else if (ui.tool === 'fog' && canEditFog()) {
      this.painting = true; this.lastFog = null; this.paint(w.x, w.y);
    }
  }
  private move(e: PointerEvent) {
    const { sx, sy } = this.pos(e), w = this.toWorld(sx, sy); this.mouse = { sx, sy };
    if (this.pan) { view.set({ x: this.pan.vx + sx - this.pan.sx, y: this.pan.vy + sy - this.pan.sy }, true); return; }
    if (this.drag) {
      const g = table.get().grid, d = this.drag; let x = w.x - d.ox, y = w.y - d.oy;
      if (g.snap) { x = Math.round(x / g.size) * g.size; y = Math.round(y / g.size) * g.size; }
      if (x !== d.x || y !== d.y) { d.x = x; d.y = y; d.moved = true; this.dirty = true; const n = performance.now(); if (n - d.last > 60) { d.last = n; moveTokenLive(d.id, x, y); } }
      return;
    }
    if (this.painting) this.paint(w.x, w.y);
    const ui = vttUi.get();
    if (ui.tool === 'ruler' && this.ruler.a && !this.ruler.frozen) { this.ruler.b = w; this.emitRuler(); }
    else if (ui.tool === 'cursor') { const h = !!this.tokenAt(w.x, w.y); if (h !== this.hoverTok) { this.hoverTok = h; this.cursor(); } }
    this.dirty = true;
  }
  private up(e: PointerEvent) {
    try { this.canvas.releasePointerCapture(e.pointerId); } catch { /* ok */ }
    if (this.pan) { this.pan = null; this.cursor(); view.set({}, false); }
    if (this.drag) {
      const d = this.drag; this.drag = null;
      const t = table.get().tokens.find((x) => x.id === d.id);
      if (t && d.moved) upsertToken({ ...t, x: d.x, y: d.y });
      this.dirty = true;
    }
    if (this.painting) { this.painting = false; this.flushFog(); }
  }
  private wheel(e: WheelEvent) {
    e.preventDefault(); const { sx, sy } = this.pos(e);
    this.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), sx, sy);
  }
  private key(e: KeyboardEvent, down: boolean) {
    const tg = e.target as HTMLElement | null, typing = !!tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName);
    if (e.code === 'Space' && !typing) { this.space = down; this.cursor(); if (down) e.preventDefault(); }
    if (!down || typing) return;
    if (e.key === 'Escape') { this.clearRuler(); vttUi.set({ selected: null, panel: null }, true); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && vttUi.get().selected) {
      const t = table.get().tokens.find((x) => x.id === vttUi.get().selected);
      if (t && canEdit(t) && this.canvas.offsetParent) removeToken(t.id);
    }
  }
  private cursor() {
    const t = vttUi.get().tool;
    this.canvas.style.cursor = this.pan ? 'grabbing' : this.space ? 'grab' : t === 'ruler' || t === 'fog' ? 'crosshair' : this.hoverTok ? 'grab' : 'default';
  }

  /* ---------- линейка ---------- */
  private clearRuler() { if (this.ruler.a) { this.ruler = { a: null, b: null, frozen: false }; this.onRuler(null); this.dirty = true; } }
  private emitRuler() {
    const r = this.ruler; if (!r.a || !r.b) { this.onRuler(null); return; }
    const g = table.get().grid, cells = Math.hypot(r.b.x - r.a.x, r.b.y - r.a.y) / g.size, ft = Math.round(cells * g.cellFt);
    const cs = Math.round(cells * 10) / 10, word = Number.isInteger(cs) ? plural(cs, ['клетка', 'клетки', 'клеток']) : 'клетки';
    const v = view.get(), p = r.frozen || !this.mouse ? { sx: r.b.x * v.z + v.x, sy: r.b.y * v.z + v.y } : this.mouse;
    this.onRuler({ sx: p.sx, sy: p.sy, text: `${ft} фт (${cs} ${word})` });
  }

  /* ---------- туман войны ---------- */
  private paint(x: number, y: number) {
    const ui = vttUi.get(), last = this.lastFog;
    if (last && Math.hypot(x - last.x, y - last.y) < ui.fogR * 0.3) return;
    this.lastFog = { x, y };
    const op: FogOp = { k: 'c', x, y, r: ui.fogR, m: ui.fogMode === 'hide' ? 1 : 0 };
    table.set((s) => ({ fog: [...s.fog, op] }), true);
    this.pendingFog.push(op);
    if (!this.fogTimer) this.fogTimer = window.setTimeout(() => { this.fogTimer = 0; this.flushFog(); }, 120);
  }
  private flushFog() { if (this.pendingFog.length) { broadcast('fog', { ops: this.pendingFog }); this.pendingFog = []; } }
  private applyFogOp(c: CanvasRenderingContext2D, op: FogOp, W: number, H: number) {
    if (op.k === 'all') { c.globalCompositeOperation = 'source-over'; if (op.m) { c.fillStyle = `rgb(${FOG})`; c.fillRect(0, 0, W, H); } else c.clearRect(0, 0, W, H); return; }
    const x = op.x!, y = op.y!, r = op.r!;
    c.globalCompositeOperation = op.m ? 'source-over' : 'destination-out';
    const g = c.createRadialGradient(x, y, r * 0.55, x, y, r); g.addColorStop(0, `rgba(${FOG},1)`); g.addColorStop(1, `rgba(${FOG},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  private syncFog() {
    const { w, h } = this.mapDims(), ops = table.get().fog, key = `${Math.round(w)}x${Math.round(h)}`;
    const reset = key !== this.fogKey || ops.length < this.fogApplied || ops[0] !== this.fogFirst;
    if (reset) {
      this.fogKey = key; this.fogRes = Math.max(1, Math.ceil(Math.max(w, h) / 4096));
      this.fogCv.width = Math.max(1, Math.round(w / this.fogRes)); this.fogCv.height = Math.max(1, Math.round(h / this.fogRes));
      this.fogApplied = 0; this.fogFirst = ops[0];
    }
    if (this.fogApplied === ops.length) return;
    const c = this.fogCv.getContext('2d')!;
    c.save(); c.scale(1 / this.fogRes, 1 / this.fogRes);
    for (let i = this.fogApplied; i < ops.length; i++) this.applyFogOp(c, ops[i], w, h);
    c.restore(); this.fogApplied = ops.length;
  }

  /* ---------- загрузка картинок ---------- */
  private ensureMap() {
    const ref = table.get().map.ref;
    if (ref === this.mapRefLoaded) return;
    this.mapRefLoaded = ref; this.mapImg = null;
    if (!ref) return;
    resolveRef(ref).then((u) => (u ? loadImage(u) : null)).then((im) => { if (this.mapRefLoaded === ref) { this.mapImg = im; this.dirty = true; } }).catch(() => { /* битая карта */ });
  }
  private tokenImg(src: string | null) {
    if (!src) return null;
    if (this.imgs.has(src)) return this.imgs.get(src)!;
    this.imgs.set(src, null);
    loadImage(src).then((im) => { this.imgs.set(src, im); this.dirty = true; }).catch(() => { /* ok */ });
    return null;
  }

  /* ---------- отрисовка ---------- */
  private draw() {
    const c = this.ctx, th = this.theme, s = table.get(); this.ensureMap();
    if (!view.get().fitted && this.mapImg && this.w) this.fit();
    const v = view.get(), isDM = canEditFog(), { w: mw, h: mh } = this.mapDims();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = th.bg; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.dpr * v.z, 0, 0, this.dpr * v.z, this.dpr * v.x, this.dpr * v.y);
    if (this.mapImg) { c.globalAlpha = 0.92; c.drawImage(this.mapImg, 0, 0, mw, mh); c.globalAlpha = 1; }
    this.drawGrid(c, v);
    this.syncFog();
    if (s.fog.length) { c.globalAlpha = isDM ? 0.55 : 1; c.drawImage(this.fogCv, 0, 0, mw, mh); c.globalAlpha = 1; }
    s.tokens.forEach((t) => this.drawToken(c, t));
    this.drawRuler(c, v);
    if (this.painting || (vttUi.get().tool === 'fog' && this.mouse && isDM)) this.drawBrush(c, v);
  }
  private drawGrid(c: CanvasRenderingContext2D, v: { x: number; y: number; z: number }) {
    const g = table.get().grid; if (!g.on) return;
    const x0 = -v.x / v.z, y0 = -v.y / v.z, x1 = x0 + this.w / v.z, y1 = y0 + this.h / v.z, n = g.size;
    if (n * v.z < 5) return;
    c.save(); c.lineWidth = 1 / v.z;
    if (g.color) { c.strokeStyle = g.color; c.globalAlpha = g.opacity; } else { c.strokeStyle = this.theme.grid; c.globalAlpha = Math.min(1, g.opacity / 0.35); }
    c.beginPath();
    for (let x = Math.floor(x0 / n) * n; x <= x1; x += n) { c.moveTo(x, y0); c.lineTo(x, y1); }
    for (let y = Math.floor(y0 / n) * n; y <= y1; y += n) { c.moveTo(x0, y); c.lineTo(x1, y); }
    c.stroke(); c.restore();
  }
  private drawToken(c: CanvasRenderingContext2D, t: Token) {
    const th = this.theme, g = table.get().grid.size, d = this.drag?.id === t.id ? this.drag : null;
    const x = d ? d.x : t.x, y = d ? d.y : t.y, R = (t.size * g) / 2 - 2, cx = x + (t.size * g) / 2, cy = y + (t.size * g) / 2, st = statusOf(t.status);
    c.save();
    c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 14; c.shadowOffsetY = 6; c.fillStyle = th.surface2.startsWith('rgba') ? '#1c222e' : th.surface2;
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill(); c.shadowColor = 'transparent';
    const im = this.tokenImg(t.img);
    c.save(); c.beginPath(); c.arc(cx, cy, R - 3, 0, Math.PI * 2); c.clip();
    if (im) c.drawImage(im, cx - R, cy - R, R * 2, R * 2);
    else { c.fillStyle = th.accent; c.globalAlpha = 0.35; c.fillRect(cx - R, cy - R, R * 2, R * 2); c.globalAlpha = 1; c.fillStyle = th.textInv; c.font = `700 ${R}px ${th.body}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((t.name[0] || '?').toUpperCase(), cx, cy + 2); }
    c.restore();
    c.lineWidth = 3; c.strokeStyle = st ? st.color : th.accent; c.beginPath(); c.arc(cx, cy, R - 1.5, 0, Math.PI * 2); c.stroke();
    if (st) { c.lineWidth = 3; c.strokeStyle = th.accent2; c.beginPath(); c.arc(cx, cy, R + 2, 0, Math.PI * 2); c.stroke(); }
    if (vttUi.get().selected === t.id) { c.setLineDash([6, 5]); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(cx, cy, R + 8, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
    // подпись-«бирка» как в макете: Имя · Статус
    const label = st ? `${t.name} · ${st.short}` : t.name;
    c.font = `700 12px ${th.body}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(label).width, bw = tw + 16, bh = 20, bx = cx - bw / 2, by = cy + R + 6;
    c.fillStyle = th.header; c.strokeStyle = th.border; c.lineWidth = 1;
    c.beginPath(); c.roundRect(bx, by, bw, bh, 4); c.fill(); c.stroke();
    c.fillStyle = th.textInv; c.fillText(label, cx, by + bh / 2 + 0.5);
    c.restore();
  }
  private drawRuler(c: CanvasRenderingContext2D, v: { z: number }) {
    const r = this.ruler; if (!r.a || !r.b) return; const th = this.theme;
    c.save(); c.lineWidth = 3 / v.z; c.strokeStyle = th.accent2; c.setLineDash([8 / v.z, 5 / v.z]);
    c.beginPath(); c.moveTo(r.a.x, r.a.y); c.lineTo(r.b.x, r.b.y); c.stroke(); c.setLineDash([]);
    c.fillStyle = th.accent2; c.beginPath(); c.arc(r.a.x, r.a.y, 5 / v.z, 0, 7); c.fill();
    c.fillStyle = th.accent; c.lineWidth = 2 / v.z; c.beginPath(); c.arc(r.b.x, r.b.y, 5 / v.z, 0, 7); c.fill(); c.stroke();
    c.restore();
  }
  private drawBrush(c: CanvasRenderingContext2D, v: { x: number; y: number; z: number }) {
    if (!this.mouse) return; const w = this.toWorld(this.mouse.sx, this.mouse.sy);
    c.save(); c.lineWidth = 2 / v.z; c.setLineDash([6 / v.z, 5 / v.z]); c.strokeStyle = vttUi.get().fogMode === 'hide' ? '#fff' : this.theme.accent2;
    c.beginPath(); c.arc(w.x, w.y, vttUi.get().fogR, 0, 7); c.stroke(); c.restore();
  }
}

export let vttEngine: VttEngine | null = null;
export const setEngine = (e: VttEngine | null) => (vttEngine = e);
