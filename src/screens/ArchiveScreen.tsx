import { useMemo, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Field, Ico, Modal } from '../components/ui';
import { FOLDER_ICONS, KIND_LABEL, addFolder, archive, deleteFolder, deleteItem, itemMeta, renameFolder, renameItem, sendToTable, uploadFiles, type Folder, type MediaItem, type MediaKind } from '../lib/archive';
import { useRefUrl } from '../lib/media';
import { toast } from '../lib/ui';

const KIND_ICON: Record<MediaKind, string> = { map: 'map', token: 'shield_person', item: 'swords' };

function MediaImg({ item }: { item: MediaItem }) {
  const url = useRefUrl(item.thumb ?? item.ref);
  return url ? <img src={url} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center themed-surface-2"><Ico n="image_not_supported" className="text-display-lg themed-muted" /></div>;
}

export function ArchiveScreen() {
  const { folders, items } = archive.use();
  const [sel, setSel] = useState<string>('all');
  const [q, setQ] = useState('');
  const [dlg, setDlg] = useState<null | 'new' | 'rename' | 'upload' | { item: MediaItem }>(null);
  const folder = folders.find((f) => f.id === sel);
  const shown = useMemo(() => items.filter((i) => (sel === 'all' || i.folderId === sel) && i.name.toLowerCase().includes(q.trim().toLowerCase())), [items, sel, q]);
  const count = (id: string) => items.filter((i) => i.folderId === id).length;

  return (
    <main className="flex-1 w-full max-w-[1400px] mx-auto p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* LEFT COLUMN: FOLDER TREE */}
      <aside className="lg:col-span-3 themed-panel p-gutter-md flex flex-col justify-between gap-gutter-lg min-h-[680px]">
        <div>
          <h1 className="themed-font-head text-title-lg font-bold mb-gutter-md pb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>Разделы архива</h1>
          <ul className="flex flex-col gap-gutter-xs">
            <li>
              <button type="button" onClick={() => setSel('all')} className={`${sel === 'all' ? '' : 'themed-pill'} w-full px-gutter-sm py-gutter-xs rounded flex items-center justify-between text-body-md ${sel === 'all' ? 'font-bold' : ''} cursor-pointer`} style={sel === 'all' ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : undefined}>
                <span className="flex items-center gap-2"><Ico n="folder_open" className="text-title-md" />Все файлы</span><span className="themed-font-mono text-label-sm">{items.length}</span>
              </button>
            </li>
            {folders.map((f) => {
              const on = sel === f.id;
              return (
                <li key={f.id}>
                  <button type="button" onClick={() => setSel(f.id)} className={`${on ? '' : 'themed-pill'} w-full px-gutter-sm py-gutter-xs rounded flex items-center justify-between text-body-md ${on ? 'font-bold' : ''} cursor-pointer`} style={on ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : undefined}>
                    <span className="flex items-center gap-2 min-w-0"><Ico n={f.icon} className="text-title-md" /><span className="truncate">{f.name}</span></span><span className="themed-font-mono text-label-sm">{count(f.id)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {folder && (
            <div className="flex gap-gutter-xs mt-gutter-sm">
              <button type="button" onClick={() => setDlg('rename')} className="themed-pill flex-1 py-1 text-label-sm font-bold flex items-center justify-center gap-1 cursor-pointer"><Pencil size={13} />Переименовать</button>
              <button type="button" onClick={() => { if (confirm(`Удалить раздел «${folder.name}» вместе с ${count(folder.id)} файлами?`)) { deleteFolder(folder.id); setSel('all'); } }} className="themed-pill flex-1 py-1 text-label-sm font-bold flex items-center justify-center gap-1 cursor-pointer"><Trash2 size={13} />Удалить</button>
            </div>
          )}
        </div>
        <button type="button" onClick={() => setDlg('new')} className="themed-btn-primary w-full py-gutter-sm text-label-lg font-bold cursor-pointer">+ Создать новый раздел</button>
      </aside>

      {/* RIGHT AREA */}
      <section className="lg:col-span-9 flex flex-col gap-gutter-md">
        <div className="themed-panel p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex-1 min-w-[260px] flex items-center gap-gutter-sm themed-surface-2 px-gutter-sm py-gutter-xs">
            <Ico n="search" className="themed-muted" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию карты или токена..." className="w-full bg-transparent border-none focus:ring-0 text-body-md p-0" />
          </div>
          <button type="button" onClick={() => (folders.length ? setDlg('upload') : toast('Сначала создайте раздел'))} className="themed-btn-primary inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs text-label-lg font-bold cursor-pointer"><Ico n="cloud_upload" className="text-title-md" /><span>Массовая загрузка</span></button>
        </div>

        {shown.length === 0 ? (
          <div className="themed-panel p-gutter-xl text-center themed-muted">
            <Ico n="photo_library" className="text-display-lg" /><p className="text-body-lg mt-gutter-sm">{items.length ? 'Ничего не найдено.' : 'Архив пуст. Создайте раздел и загрузите картинки.'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {shown.map((it) => (
              <article key={it.id} className="media-card themed-panel p-gutter-sm flex flex-col gap-gutter-sm">
                <div className="relative h-44 overflow-hidden rounded">
                  <MediaImg item={it} />
                  <div className="media-actions opacity-0 transition-opacity duration-state-change absolute inset-0 flex flex-col items-center justify-center gap-gutter-xs p-gutter-sm" style={{ backgroundColor: 'rgba(15, 12, 10, 0.78)' }}>
                    <div className="absolute top-1 right-1 flex gap-1">
                      <button type="button" title="Изменить" onClick={() => setDlg({ item: it })} className="themed-pill p-1.5 cursor-pointer"><Pencil size={13} /></button>
                      <button type="button" title="Удалить" onClick={() => confirm(`Удалить «${it.name}»?`) && deleteItem(it.id)} className="themed-pill p-1.5 cursor-pointer"><Trash2 size={13} /></button>
                    </div>
                    <button type="button" onClick={() => sendToTable(it, 'map')} className="themed-btn-primary w-full py-1.5 text-center text-label-sm font-bold cursor-pointer">На стол как карту</button>
                    <button type="button" onClick={() => sendToTable(it, 'token')} className="themed-pill w-full py-1.5 text-center text-label-sm font-bold cursor-pointer">На стол как токен</button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-bold text-body-md truncate">{it.name}</span>
                  <span className="themed-muted themed-font-mono text-label-sm shrink-0">{itemMeta(it)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {dlg === 'new' && <FolderDialog onClose={() => setDlg(null)} onSave={(n, ic, k) => { addFolder(n, ic, k); setDlg(null); }} />}
      {dlg === 'rename' && folder && <FolderDialog folder={folder} onClose={() => setDlg(null)} onSave={(n, ic) => { renameFolder(folder.id, n, ic); setDlg(null); }} />}
      {dlg === 'upload' && <UploadDialog folders={folders} initial={folder?.id ?? folders[0]?.id} onClose={() => setDlg(null)} />}
      {dlg && typeof dlg === 'object' && <ItemDialog item={dlg.item} folders={folders} onClose={() => setDlg(null)} />}
    </main>
  );
}

function FolderDialog({ folder, onClose, onSave }: { folder?: Folder; onClose: () => void; onSave: (name: string, icon: string, kind: MediaKind) => void }) {
  const [name, setName] = useState(folder?.name ?? ''), [icon, setIcon] = useState(folder?.icon ?? 'map'), [kind, setKind] = useState<MediaKind>(folder?.kind ?? 'map');
  return (
    <Modal title={folder ? 'Переименовать раздел' : 'Новый раздел'} onClose={onClose}>
      <div className="flex flex-col gap-gutter-md">
        <Field label="Название"><input autoFocus className="themed-input" value={name} placeholder="Например: Токены НПС" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && name.trim() && onSave(name, icon, kind)} /></Field>
        {!folder && <Field label="Что хранится в разделе"><div className="grid grid-cols-3 gap-gutter-xs">{(Object.keys(KIND_LABEL) as MediaKind[]).map((k) => <button key={k} type="button" onClick={() => { setKind(k); setIcon(KIND_ICON[k]); }} className={`${kind === k ? 'themed-btn-primary' : 'themed-pill'} py-1 text-label-sm font-bold cursor-pointer`}>{KIND_LABEL[k]}</button>)}</div></Field>}
        <Field label="Значок"><div className="flex flex-wrap gap-gutter-xs">{FOLDER_ICONS.map((i) => <button key={i} type="button" onClick={() => setIcon(i)} className={`${icon === i ? 'themed-btn-primary' : 'themed-pill'} w-10 h-10 flex items-center justify-center cursor-pointer`}><Ico n={i} className="text-title-lg" /></button>)}</div></Field>
        <button type="button" disabled={!name.trim()} onClick={() => onSave(name, icon, kind)} className="themed-btn-primary py-gutter-sm text-label-lg font-bold cursor-pointer">{folder ? 'Сохранить' : 'Создать раздел'}</button>
      </div>
    </Modal>
  );
}

function UploadDialog({ folders, initial, onClose }: { folders: Folder[]; initial?: string; onClose: () => void }) {
  const [fid, setFid] = useState(initial ?? folders[0].id), [files, setFiles] = useState<File[]>([]), [prog, setProg] = useState<[number, number] | null>(null);
  const inp = useRef<HTMLInputElement>(null);
  const add = (l: FileList | null) => l && setFiles((f) => [...f, ...Array.from(l).filter((x) => x.type.startsWith('image/'))]);
  const go = async () => { const f = folders.find((x) => x.id === fid)!; setProg([0, files.length]); const n = await uploadFiles(files, f, (d, t) => setProg([d, t])); toast(`Загружено файлов: ${n}`); onClose(); };
  return (
    <Modal title="Массовая загрузка" onClose={onClose}>
      <div className="flex flex-col gap-gutter-md">
        <Field label="В раздел"><select className="themed-input" value={fid} onChange={(e) => setFid(e.target.value)}>{folders.map((f) => <option key={f.id} value={f.id}>{f.name} ({KIND_LABEL[f.kind]})</option>)}</select></Field>
        <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }} onClick={() => inp.current?.click()} className="themed-surface-2 p-gutter-lg text-center cursor-pointer" style={{ borderStyle: 'dashed' }}>
          <Ico n="cloud_upload" className="text-display-lg themed-accent2-text" /><p className="text-body-md">Перетащите картинки сюда или нажмите для выбора</p>
          <p className="themed-muted text-label-sm">{files.length ? `Выбрано: ${files.length}` : 'PNG, JPG, WebP, GIF, SVG'}</p>
          <input ref={inp} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </div>
        {files.length > 0 && <ul className="max-h-32 overflow-y-auto text-label-sm themed-muted">{files.map((f, i) => <li key={i} className="truncate">{f.name}</li>)}</ul>}
        <button type="button" disabled={!files.length || !!prog} onClick={go} className="themed-btn-primary py-gutter-sm text-label-lg font-bold cursor-pointer">{prog ? `Загрузка ${prog[0]} / ${prog[1]}…` : 'Загрузить'}</button>
      </div>
    </Modal>
  );
}

function ItemDialog({ item, folders, onClose }: { item: MediaItem; folders: Folder[]; onClose: () => void }) {
  const [name, setName] = useState(item.name), [size, setSize] = useState(item.size), [fid, setFid] = useState(item.folderId);
  return (
    <Modal title="Изменить файл" onClose={onClose}>
      <div className="flex flex-col gap-gutter-md">
        <Field label="Название"><input autoFocus className="themed-input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Раздел"><select className="themed-input" value={fid} onChange={(e) => setFid(e.target.value)}>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>
        {item.kind === 'token' && <Field label="Размер токена"><div className="grid grid-cols-4 gap-gutter-xs">{[1, 2, 3, 4].map((s) => <button key={s} type="button" onClick={() => setSize(s)} className={`${size === s ? 'themed-btn-primary' : 'themed-pill'} py-1 text-label-sm font-bold themed-font-mono cursor-pointer`}>{s}x{s}</button>)}</div></Field>}
        <button type="button" disabled={!name.trim()} onClick={() => { renameItem(item.id, { name: name.trim(), size, folderId: fid }); onClose(); }} className="themed-btn-primary py-gutter-sm text-label-lg font-bold cursor-pointer">Сохранить</button>
      </div>
    </Modal>
  );
}
