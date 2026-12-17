export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const sgn = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function plural(n: number, f: [string, string, string]) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return f[2];
  if (b > 1 && b < 5) return f[1];
  return b === 1 ? f[0] : f[2];
}

export function timeAgo(ts: number) {
  const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (m < 1) return 'только что';
  if (m < 60) return `${m} ${plural(m, ['минуту', 'минуты', 'минут'])} назад`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ${plural(h, ['час', 'часа', 'часов'])} назад`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'вчера';
  return `${d} ${plural(d, ['день', 'дня', 'дней'])} назад`;
}

export function fmtClock(sec: number) {
  if (!isFinite(sec)) return '00:00';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('image load failed'));
    im.src = src;
  });
}

export function blobToDataURL(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
}

/** Уменьшает картинку до max px по большей стороне. Возвращает blob + исходные размеры. */
export async function downscale(blob: Blob, max: number, type: 'image/jpeg' | 'image/png' = 'image/jpeg', q = 0.88) {
  const url = URL.createObjectURL(blob);
  try {
    const im = await loadImage(url);
    const w0 = im.naturalWidth || 512, h0 = im.naturalHeight || 512;
    const k = Math.min(1, max / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d')!;
    if (type === 'image/jpeg') { x.fillStyle = '#1b1510'; x.fillRect(0, 0, w, h); }
    x.drawImage(im, 0, 0, w, h);
    const out: Blob = await new Promise((r) => c.toBlob((b) => r(b!), type, q));
    return { blob: out, w, h, srcW: w0, srcH: h0 };
  } finally { URL.revokeObjectURL(url); }
}

export async function fileToSmallDataURL(f: Blob, max: number, type: 'image/jpeg' | 'image/png' = 'image/jpeg') {
  const { blob } = await downscale(f, max, type, 0.85);
  return blobToDataURL(blob);
}

export async function svgToDataURL(svg: string, size: number) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const im = await loadImage(url);
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    c.getContext('2d')!.drawImage(im, 0, 0, size, size);
    return c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

/** Детерминированный аватар-заглушка с инициалами. */
export function avatarFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const ini = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').replace(/[^\p{L}\p{N}]/gu, '').toUpperCase() || '?';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect width='96' height='96' fill='hsl(${h},32%,30%)'/><text x='48' y='62' font-family='Georgia,serif' font-size='38' font-weight='700' text-anchor='middle' fill='#F4ECD8'>${ini}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export function downloadText(name: string, text: string, mime = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function safeFileName(s: string) { return (s || 'file').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'file'; }
