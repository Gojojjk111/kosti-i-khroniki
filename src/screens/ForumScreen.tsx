import { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Field, Modal } from '../components/ui';
import { character } from '../lib/character';
import { ABILITIES, abMod, normalizeCharacter } from '../lib/dnd';
import { CATS, addComment, catLabel, createPost, deletePost, forum, myId, watchForum, type Cat, type Comment, type Post, type Video } from '../lib/forum';
import { putShared, useRefUrl } from '../lib/media';
import { roleLabel, type Role } from '../lib/profile';
import { goTab, toast } from '../lib/ui';
import { avatarFor, fmtClock, plural, sgn, timeAgo } from '../lib/util';

const roleShort = (r: Role) => (r === 'player' ? 'Игрок' : r === 'dm' ? 'Мастер' : 'Игрок и Мастер');
const RoleBadge = ({ r }: { r: Role }) => r === 'player'
  ? <span className="themed-surface-2 px-gutter-xs py-0.5 text-label-sm font-bold">{roleShort(r)}</span>
  : <span className="px-gutter-xs py-0.5 rounded text-label-sm font-bold" style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' }}>{roleShort(r)}</span>;

export function ForumScreen() {
  const { posts } = forum.use();
  const [cat, setCat] = useState<'all' | Cat>('all'), [make, setMake] = useState(false);
  useEffect(() => watchForum(), []);
  const list = useMemo(() => posts.filter((p) => cat === 'all' || p.category === cat).sort((a, b) => b.createdAt - a.createdAt), [posts, cat]);
  // видео-посты — на всю ширину, остальные — по два в ряд, как в макете
  const rows: (Post | Post[])[] = [];
  list.forEach((p) => { if (p.video) rows.push(p); else { const l = rows[rows.length - 1]; if (Array.isArray(l)) l.push(p); else rows.push([p]); } });

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto p-gutter-lg flex flex-col gap-gutter-md">
      <section className="themed-panel p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {CATS.map((c) => (
            <button key={c.key} type="button" onClick={() => setCat(c.key)} className={`${cat === c.key ? '' : 'themed-pill'} px-gutter-sm py-1 rounded text-label-sm font-bold cursor-pointer`} style={cat === c.key ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : undefined}>{c.label}</button>
          ))}
        </div>
        <button type="button" onClick={() => setMake(true)} className="themed-btn-primary px-gutter-md py-gutter-xs text-label-sm font-bold cursor-pointer">+ Создать тему</button>
      </section>

      {rows.length === 0 && <div className="themed-panel p-gutter-xl text-center themed-muted text-body-lg">В этой рубрике пока нет постов. Создайте первую тему!</div>}
      {rows.map((r, i) => Array.isArray(r)
        ? <div key={i} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">{r.map((p) => <PostCard key={p.id} post={p} />)}</div>
        : <PostCard key={r.id} post={r} full />)}
      {make && <NewPostDialog onClose={() => setMake(false)} />}
    </main>
  );
}

function Author({ post }: { post: Post }) {
  return (
    <div className="flex items-center gap-gutter-sm">
      <img src={avatarFor(post.authorName)} alt={post.authorName} className="w-9 h-9 rounded-full object-cover" />
      <div className="min-w-0">
        <div className="flex items-center gap-gutter-xs"><span className="font-bold text-body-md truncate">{post.authorName}</span><RoleBadge r={post.authorRole} /></div>
        <div className="themed-muted text-label-sm">{catLabel(post.category)} · {timeAgo(post.createdAt)}</div>
      </div>
    </div>
  );
}

function PostCard({ post, full }: { post: Post; full?: boolean }) {
  const mine = post.authorId === myId();
  const del = mine && <button type="button" title="Удалить тему" onClick={() => confirm('Удалить тему?') && deletePost(post.id)} className="themed-pill p-1.5 cursor-pointer shrink-0"><Trash2 size={14} /></button>;
  const take = () => {
    if (!post.character) return;
    const cur = character.get();
    if (cur.name && !confirm(`Заменить текущий лист «${cur.name}» персонажем «${post.character.name}»?`)) return;
    character.replace(normalizeCharacter(post.character), false); toast(`«${post.character.name}» забран в ваш лист`); goTab('sheet');
  };
  const c = post.character;
  if (full) return (
    <article className="themed-panel p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm"><Author post={post} />{del}</div>
      <h2 className="themed-font-head text-headline-md font-bold">{post.title}</h2>
      {post.body && <p className="text-body-md whitespace-pre-wrap">{post.body}</p>}
      {post.video && <VideoBlock v={post.video} />}
      <Comments post={post} defaultOpen />
    </article>
  );
  return (
    <article className="themed-panel p-gutter-md flex flex-col justify-between gap-gutter-md">
      <div>
        <div className="flex items-start justify-between gap-gutter-sm mb-gutter-sm"><Author post={post} />{del}</div>
        <h3 className="themed-font-head text-title-lg font-bold mb-gutter-xs">{post.title}</h3>
        {post.body && <p className="text-body-md whitespace-pre-wrap mb-gutter-xs">{post.body}</p>}
        {c && (
          <div className="themed-surface-2 p-gutter-sm flex items-center justify-between gap-gutter-sm">
            <div className="min-w-0">
              <div className="font-bold text-body-md">{[c.race, `КД ${c.ac}`, `Хиты ${c.hp.max}`].filter(Boolean).join(' · ')}</div>
              <div className="themed-muted themed-font-mono text-label-sm">{ABILITIES.map((a) => `${a.short} ${sgn(abMod(c, a.key))}`).join(' · ')}</div>
            </div>
            <button type="button" onClick={take} className="themed-btn-primary px-gutter-sm py-1.5 text-label-sm font-bold shrink-0 cursor-pointer">Забрать в свой лист</button>
          </div>
        )}
        {post.meta && (post.meta.system || post.meta.when || post.meta.seats) && (
          <div className="themed-surface-2 p-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm text-label-sm">
            <span>{post.meta.system && <>Система: <strong>{post.meta.system}</strong></>}{post.meta.system && post.meta.when && ' · '}{post.meta.when}</span>
            {post.meta.seats && <span className="font-bold" style={{ color: 'var(--t-accent)' }}>{post.meta.seats}</span>}
          </div>
        )}
      </div>
      <Comments post={post} />
    </article>
  );
}

function Comments({ post, defaultOpen }: { post: Post; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen), [text, setText] = useState(''), [reply, setReply] = useState<Comment | null>(null);
  const n = post.comments.length, top = post.comments.filter((c) => !c.parentId);
  const kids = (id: string) => post.comments.filter((c) => c.parentId === id);
  const send = () => { if (!text.trim()) return; addComment(post.id, text.trim(), reply?.id ?? null); setText(''); setReply(null); };
  const Node = ({ c, depth }: { c: Comment; depth: number }) => (
    <div className={depth ? 'mt-gutter-sm pl-gutter-md border-l-2 flex flex-col gap-1' : 'themed-surface-2 p-gutter-sm'} style={depth ? { borderColor: 'var(--t-accent-2)' } : undefined}>
      <div className="flex items-center gap-2 text-label-sm font-bold mb-1">{c.authorName} <span className="themed-muted font-normal">· {roleShort(c.authorRole)} · {timeAgo(c.createdAt)}</span></div>
      <p className="text-body-md whitespace-pre-wrap">{c.text}</p>
      <button type="button" onClick={() => { setReply(c); setOpen(true); }} className="themed-muted text-label-sm font-bold self-start hover:underline cursor-pointer">Ответить</button>
      {kids(c.id).map((k) => <Node key={k.id} c={k} depth={Math.min(depth + 1, 3)} />)}
    </div>
  );
  return (
    <div className={open ? 'pt-gutter-sm flex flex-col gap-gutter-sm' : ''} style={open ? { borderTop: '1px solid var(--t-border-subtle)' } : undefined}>
      <button type="button" onClick={() => setOpen(!open)} className="text-label-lg font-bold self-start cursor-pointer text-left">Обсуждение ({n} {plural(n, ['комментарий', 'комментария', 'комментариев'])}) {open ? '▴' : '▾'}</button>
      {open && <>
        {top.map((c) => <Node key={c.id} c={c} depth={0} />)}
        <div className="flex flex-col gap-gutter-xs">
          {reply && <div className="themed-muted text-label-sm">Ответ для {reply.authorName} <button type="button" onClick={() => setReply(null)} className="underline cursor-pointer">отмена</button></div>}
          <div className="flex gap-gutter-xs">
            <input className="themed-input" placeholder="Написать комментарий…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
            <button type="button" onClick={send} disabled={!text.trim()} className="themed-btn-primary px-gutter-md text-label-sm font-bold cursor-pointer">Отправить</button>
          </div>
        </div>
      </>}
    </div>
  );
}

function embedUrl(u: string): string | null {
  try {
    const x = new URL(u), h = x.hostname.replace(/^www\./, '');
    if (h === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${x.pathname.slice(1)}`;
    if (h.endsWith('youtube.com')) { const id = x.searchParams.get('v') || x.pathname.split('/').pop(); return id ? `https://www.youtube-nocookie.com/embed/${id}` : null; }
    if (h === 'vimeo.com') return `https://player.vimeo.com/video/${x.pathname.split('/').filter(Boolean).pop()}`;
    if (h === 'rutube.ru') { const id = x.pathname.split('/').filter(Boolean).pop(); return `https://rutube.ru/play/embed/${id}`; }
  } catch { /* не ссылка */ }
  return null;
}

function VideoBlock({ v }: { v: Video }) {
  const src = useRefUrl(v.kind === 'file' ? v.ref : null);
  const [cur, setCur] = useState(0), [dur, setDur] = useState(0), vid = useRef<HTMLVideoElement>(null);
  const embed = v.kind === 'url' && v.url ? embedUrl(v.url) : null;
  const footer = v.kind === 'demo' ? v.name : v.kind === 'file' ? v.name || 'Загруженный файл' : v.url ? new URL(v.url, location.href).hostname : '';
  return (
    <div className="relative rounded overflow-hidden border" style={{ borderColor: 'var(--t-border)' }}>
      {v.kind === 'demo' && <>
        <img src={v.poster} alt="Превью видео обзора" className="w-full h-64 object-cover" />
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <button type="button" aria-label="Воспроизвести видео" onClick={() => toast('Это демо-превью. Прикрепите свой видеофайл или ссылку к теме.')} className="w-16 h-16 rounded-full flex items-center justify-center cursor-pointer" style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)', border: '2px solid var(--t-accent-2)' }}>
            <span className="material-symbols-outlined text-display-lg" aria-hidden="true">play_arrow</span>
          </button>
        </div>
      </>}
      {v.kind === 'file' && (src ? <video ref={vid} src={src} controls playsInline preload="metadata" className="w-full max-h-[460px] bg-black" onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} /> : <div className="h-64 flex items-center justify-center themed-muted">Видео недоступно на этом устройстве</div>)}
      {v.kind === 'url' && (embed ? <iframe src={embed} title="Видео" className="w-full aspect-video" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /> : <video src={v.url} controls playsInline preload="metadata" className="w-full max-h-[460px] bg-black" onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />)}
      <div className="px-gutter-md py-gutter-xs flex items-center justify-between text-label-sm" style={{ backgroundColor: 'var(--t-header)', color: 'var(--t-text-inv)' }}>
        <span className="themed-font-mono">{v.kind === 'demo' ? '04:18 / 22:45' : embed ? 'Встроенный плеер' : `${fmtClock(cur)} / ${fmtClock(dur)}`}</span>
        <span className="truncate ml-gutter-sm">{footer}</span>
      </div>
    </div>
  );
}

function NewPostDialog({ onClose }: { onClose: () => void }) {
  const [category, setCategory] = useState<Cat>('players'), [title, setTitle] = useState(''), [body, setBody] = useState('');
  const [vMode, setVMode] = useState<'none' | 'file' | 'url'>('none'), [vFile, setVFile] = useState<File | null>(null), [vUrl, setVUrl] = useState('');
  const [attach, setAttach] = useState(false), [meta, setMeta] = useState({ system: 'D&D 5e', when: '', seats: '' }), [busy, setBusy] = useState(false);
  const chr = character.use();
  const recruit = category === 'players' || category === 'dm';
  const submit = async () => {
    setBusy(true);
    try {
      let video: Video | undefined;
      if (vMode === 'file' && vFile) video = { kind: 'file', ref: await putShared(vFile, 'videos'), name: vFile.name };
      else if (vMode === 'url' && vUrl.trim()) { try { new URL(vUrl.trim()); } catch { toast('Некорректная ссылка на видео'); setBusy(false); return; } video = { kind: 'url', url: vUrl.trim() }; }
      createPost({ category, title: title.trim(), body: body.trim(), video, character: attach || category === 'chars' ? { ...chr } : undefined, meta: recruit && (meta.when || meta.seats || meta.system) ? meta : undefined });
      toast('Тема опубликована'); onClose();
    } catch { toast('Не удалось опубликовать тему'); setBusy(false); }
  };
  return (
    <Modal title="Новая тема" onClose={onClose} wide>
      <div className="flex flex-col gap-gutter-md">
        <Field label="Рубрика"><select className="themed-input" value={category} onChange={(e) => setCategory(e.target.value as Cat)}>{CATS.filter((c) => c.key !== 'all').map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></Field>
        <Field label="Заголовок"><input className="themed-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="О чём тема?" /></Field>
        <Field label="Текст"><textarea className="themed-input min-h-[110px]" value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        {recruit && <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-xs">
          <Field label="Система"><input className="themed-input" value={meta.system} onChange={(e) => setMeta({ ...meta, system: e.target.value })} /></Field>
          <Field label="Когда играем"><input className="themed-input" placeholder="Пятница, 19:30 МСК" value={meta.when} onChange={(e) => setMeta({ ...meta, when: e.target.value })} /></Field>
          <Field label="Места"><input className="themed-input" placeholder="Свободно мест: 2 из 4" value={meta.seats} onChange={(e) => setMeta({ ...meta, seats: e.target.value })} /></Field>
        </div>}
        <Field label="Видео">
          <div className="flex gap-gutter-xs mb-gutter-xs">{([['none', 'Без видео'], ['file', 'Файл'], ['url', 'Ссылка']] as const).map(([k, l]) => <button key={k} type="button" onClick={() => setVMode(k)} className={`${vMode === k ? 'themed-btn-primary' : 'themed-pill'} px-gutter-sm py-1 text-label-sm font-bold cursor-pointer`}>{l}</button>)}</div>
          {vMode === 'file' && <input type="file" accept="video/*" className="text-body-md" onChange={(e) => setVFile(e.target.files?.[0] ?? null)} />}
          {vMode === 'url' && <input className="themed-input" placeholder="YouTube, Vimeo, RuTube или прямая ссылка на .mp4" value={vUrl} onChange={(e) => setVUrl(e.target.value)} />}
        </Field>
        {category !== 'chars' && <label className="flex items-center gap-gutter-sm text-body-md cursor-pointer"><input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} /> Прикрепить карточку моего персонажа ({chr.name})</label>}
        {category === 'chars' && <p className="themed-muted text-label-sm">К теме будет приложен ваш текущий персонаж: {chr.name}. Другие игроки смогут забрать его кнопкой «Забрать в свой лист».</p>}
        <button type="button" disabled={!title.trim() || busy || (vMode === 'file' && !vFile)} onClick={submit} className="themed-btn-primary py-gutter-sm text-label-lg font-bold cursor-pointer">{busy ? 'Публикация…' : 'Опубликовать'}</button>
      </div>
    </Modal>
  );
}
void roleLabel;
