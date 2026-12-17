import { useEffect, useState } from 'react';
import { cloudUpload, session } from './cloud';
import { blobToDataURL, downscale, uid } from './util';

/* ---------- IndexedDB: хранилище файлов (карты, токены, видео) ---------- */
let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open('kih-media', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('blobs');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));
const tx = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const d = await db();
  return new Promise((res, rej) => {
    const r = fn(d.transaction('blobs', mode).objectStore('blobs'));
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
};

/** Ссылка на файл: `idb:<id>` (локально) либо обычный URL / data: URL. */
export async function putLocal(blob: Blob): Promise<string> {
  const id = uid() + uid();
  await tx('readwrite', (s) => s.put(blob, id));
  return 'idb:' + id;
}
/** Если пользователь вошёл и Supabase подключён — кладём в облако, иначе локально. */
export async function putShared(blob: Blob, folder: string): Promise<string> {
  if (session.get().user) { const u = await cloudUpload(blob, folder); if (u) return u; }
  return putLocal(blob);
}
export async function delRef(ref?: string | null) {
  if (ref?.startsWith('idb:')) { urlCache.delete(ref); try { await tx('readwrite', (s) => s.delete(ref.slice(4))); } catch { /* ok */ } }
}
export async function refToBlob(ref: string): Promise<Blob | undefined> {
  if (ref.startsWith('idb:')) return (await tx('readonly', (s) => s.get(ref.slice(4)))) as Blob | undefined;
  try { return await (await fetch(ref)).blob(); } catch { return undefined; }
}

const urlCache = new Map<string, Promise<string>>();
export function resolveRef(ref: string): Promise<string> {
  if (!ref.startsWith('idb:')) return Promise.resolve(ref);
  let p = urlCache.get(ref);
  if (!p) {
    p = refToBlob(ref).then((b) => (b ? URL.createObjectURL(b) : ''));
    urlCache.set(ref, p);
  }
  return p;
}
export function useRefUrl(ref?: string | null): string | null {
  const [url, setUrl] = useState<string | null>(ref && !ref.startsWith('idb:') ? ref : null);
  useEffect(() => {
    let alive = true;
    if (!ref) { setUrl(null); return; }
    resolveRef(ref).then((u) => { if (alive) setUrl(u || null); });
    return () => { alive = false; };
  }, [ref]);
  return url;
}

/**
 * Делает ссылку пригодной для передачи другим игрокам:
 * облачный URL (если есть Supabase) или уменьшенный data:-URL для локального канала.
 */
export async function shareRef(ref: string): Promise<string> {
  if (!ref.startsWith('idb:')) return ref;
  const b = await refToBlob(ref);
  if (!b) return '';
  if (session.get().user) { const u = await cloudUpload(b, 'maps'); if (u) return u; }
  const { blob } = await downscale(b, 1800, 'image/jpeg', 0.8);
  return blobToDataURL(blob);
}
/** Приём чужой карты: data:-URL переносим в локальный IndexedDB, чтобы не раздувать localStorage. */
export async function importRemoteRef(ref: string): Promise<string> {
  if (!ref.startsWith('data:')) return ref;
  const b = await (await fetch(ref)).blob();
  return putLocal(b);
}
