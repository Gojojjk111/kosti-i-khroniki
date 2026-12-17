import { createStore } from './store';
import { delRef, putLocal, putShared, resolveRef } from './media';
import { addToken, setMap, table } from './table';
import { goTab, toast } from './ui';
import { downscale, fileToSmallDataURL, svgToDataURL, uid } from './util';
import { dungeonMapSvg, forestMapSvg, tokenArt } from './seed';

export type MediaKind = 'map' | 'token' | 'item';
export interface Folder { id: string; name: string; icon: string; kind: MediaKind }
export interface MediaItem { id: string; name: string; folderId: string; kind: MediaKind; ref: string; w: number; h: number; size: number; thumb?: string }
export const archive = createStore<{ folders: Folder[]; items: MediaItem[]; seeded: boolean }>('archive', { folders: [], items: [], seeded: false }, { cloud: true });

export const FOLDER_ICONS = ['map', 'shield_person', 'skull', 'swords', 'castle', 'pets', 'diamond', 'auto_stories'];
export const KIND_LABEL: Record<MediaKind, string> = { map: 'Карты', token: 'Токены', item: 'Предметы' };
export const itemMeta = (i: MediaItem) => (i.kind === 'map' ? `${Math.round(i.w / 64)}x${Math.round(i.h / 64)}` : i.kind === 'token' ? `Токен ${i.size}x${i.size}` : 'Артефакт');

/** Первый запуск: заливаем в архив разделы и картинки из макета. */
export async function ensureSeed() {
  if (archive.get().seeded) return;
  const mk = async (svg: string, w: number, h: number, kind: MediaKind, name: string, folderId: string, size = 1): Promise<MediaItem> => {
    const png = await svgToDataURL(svg, kind === 'map' ? 1 : 192).catch(() => '');
    let ref: string, thumb: string | undefined;
    if (kind === 'map') ref = await putLocal(new Blob([svg], { type: 'image/svg+xml' }));
    else { ref = await putLocal(await (await fetch(png)).blob()); thumb = png; }
    return { id: uid(), name, folderId, kind, ref, w, h, size, thumb };
  };
  const f = { maps: uid(), players: uid(), npc: uid(), items: uid() };
  const folders: Folder[] = [
    { id: f.maps, name: 'Карты локаций', icon: 'map', kind: 'map' },
    { id: f.players, name: 'Токены игроков', icon: 'shield_person', kind: 'token' },
    { id: f.npc, name: 'Токены НПС и монстров', icon: 'skull', kind: 'token' },
    { id: f.items, name: 'Предметы и артефакты', icon: 'swords', kind: 'item' },
  ];
  const items = await Promise.all([
    mk(dungeonMapSvg(), 2048, 1152, 'map', 'Подземелье Таверны', f.maps),
    mk(forestMapSvg(), 1792, 1024, 'map', 'Засада на лесной дороге', f.maps),
    mk(tokenArt.hero, 192, 192, 'token', 'Аларик фон Равен', f.players),
    mk(tokenArt.dragon, 192, 192, 'token', 'Древний красный дракон', f.npc, 4),
    mk(tokenArt.goblin, 192, 192, 'token', 'Гоблин-лазутчик', f.npc),
    mk(tokenArt.skeleton, 192, 192, 'token', 'Костяной страж', f.npc),
    mk(tokenArt.blade, 192, 192, 'item', 'Клинок Ворона +1', f.items),
  ]);
  archive.set({ folders, items, seeded: true });
  // стартовая сцена стола, как в макете: карта таверны и три токена
  if (!table.get().map.ref && table.get().tokens.length === 0) {
    const map = items[0];
    table.set({ map: { ref: map.ref, w: map.w, h: map.h, scale: 1, name: map.name }, tokens: [
      { id: uid(), name: 'Аларик', img: items[2].thumb ?? null, size: 1, x: 384, y: 320, status: 'concentration', ownerId: 'seed' },
      { id: uid(), name: 'Гоблин', img: items[4].thumb ?? null, size: 1, x: 640, y: 256, status: 'wounded', ownerId: 'seed' },
      { id: uid(), name: 'Костяной страж', img: items[5].thumb ?? null, size: 1, x: 768, y: 448, status: '', ownerId: 'seed' },
    ] }, true);
  }
}

export const addFolder = (name: string, icon: string, kind: MediaKind) => archive.set((s) => ({ folders: [...s.folders, { id: uid(), name: name.trim() || 'Новый раздел', icon, kind }] }));
export const renameFolder = (id: string, name: string, icon?: string) => archive.set((s) => ({ folders: s.folders.map((f) => (f.id === id ? { ...f, name: name.trim() || f.name, icon: icon ?? f.icon } : f)) }));
export function deleteFolder(id: string) {
  const dead = archive.get().items.filter((i) => i.folderId === id);
  dead.forEach((i) => void delRef(i.ref));
  archive.set((s) => ({ folders: s.folders.filter((f) => f.id !== id), items: s.items.filter((i) => i.folderId !== id) }));
}
export const renameItem = (id: string, p: Partial<Pick<MediaItem, 'name' | 'size' | 'folderId'>>) => archive.set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...p } : i)) }));
export function deleteItem(id: string) {
  const it = archive.get().items.find((i) => i.id === id);
  if (it) void delRef(it.ref);
  archive.set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
}

/** Массовая загрузка в раздел. Тип файлов берётся из типа раздела. */
export async function uploadFiles(files: File[], folder: Folder, onProgress?: (done: number, total: number) => void) {
  let done = 0; const added: MediaItem[] = [];
  for (const f of files) {
    if (!f.type.startsWith('image/')) { toast(`«${f.name}» — не изображение, пропущено`); continue; }
    try {
      const isMap = folder.kind === 'map';
      const { blob, w, h } = await downscale(f, isMap ? 4096 : 512, isMap ? 'image/jpeg' : 'image/png', 0.9);
      const ref = await putShared(blob, folder.kind);
      const thumb = !isMap ? await fileToSmallDataURL(blob, 192, 'image/png') : undefined;
      added.push({ id: uid(), name: f.name.replace(/\.[^.]+$/, ''), folderId: folder.id, kind: folder.kind, ref, w, h, size: 1, thumb });
    } catch { toast(`Не удалось загрузить «${f.name}»`); }
    onProgress?.(++done, files.length);
  }
  archive.set((s) => ({ items: [...added, ...s.items] }));
  return added.length;
}

/** Кнопки «На стол как карту / как токен». */
export async function sendToTable(item: MediaItem, as: 'map' | 'token') {
  if (as === 'map') {
    await setMap(item.ref, item.name, item.w, item.h);
  } else {
    const img = item.thumb ?? (await fileToSmallDataURL(await (await fetch(await resolveRef(item.ref))).blob(), 192, 'image/png'));
    addToken({ name: item.name, img, size: item.kind === 'token' ? item.size : 1 });
  }
  toast(as === 'map' ? `Карта «${item.name}» отправлена на стол` : `Токен «${item.name}» добавлен на стол`);
  goTab('table');
}
