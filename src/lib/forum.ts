import { createStore } from './store';
import { cloudDeletePost, cloudLoadPosts, cloudSavePost, cloudWatchPosts, session } from './cloud';
import { cloudEnabled } from './supabase';
import { defaultCharacter, type Character } from './dnd';
import { profile, type Role } from './profile';
import { uid } from './util';

export type Cat = 'players' | 'dm' | 'chars' | 'articles';
export const CATS: { key: 'all' | Cat; label: string }[] = [
  { key: 'all', label: 'Все посты' }, { key: 'players', label: 'Поиск игроков' }, { key: 'dm', label: 'Поиск мастера' },
  { key: 'chars', label: 'Готовые персонажи' }, { key: 'articles', label: 'Статьи, советы и свои системы' },
];
export const catLabel = (c: Cat) => CATS.find((x) => x.key === c)!.label;

export interface Comment { id: string; authorId: string; authorName: string; authorRole: Role; text: string; createdAt: number; parentId: string | null }
export interface Video { kind: 'file' | 'url' | 'demo'; ref?: string; url?: string; poster?: string; name?: string }
export interface Post {
  id: string; authorId: string; authorName: string; authorRole: Role; category: Cat; title: string; body: string; createdAt: number;
  video?: Video; character?: Character; meta?: { system?: string; when?: string; seats?: string }; comments: Comment[];
}

const poster = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1280' height='512' viewBox='0 0 1280 512'><defs><radialGradient id='g' cx='.5' cy='.45' r='.7'><stop offset='0' stop-color='#4a2a5e'/><stop offset='1' stop-color='#120a18'/></radialGradient></defs><rect width='1280' height='512' fill='url(#g)'/><g fill='none' stroke='#b08d57' stroke-width='3' opacity='.7'><circle cx='640' cy='256' r='150'/><circle cx='640' cy='256' r='110' stroke-dasharray='10 12'/><path d='M640 106 L770 331 H510Z'/></g><g fill='#7ad7e0' opacity='.8'><circle cx='640' cy='256' r='12'/></g></svg>`)}`;
const ago = (h: number) => Date.now() - h * 3600_000;

export const forum = createStore<{ posts: Post[] }>('forum', {
  posts: [
    { id: 'seed1', authorId: 'u-kat', authorName: 'Катерина Волкова', authorRole: 'dm', category: 'articles', createdAt: ago(2),
      title: 'Разбор хоумбрю-механики «Кровавый утомляющий каст» и запись 14-й сессии',
      body: 'Делюсь нашей переработанной системой расхода ячеек на высоких уровнях и полным разбором того, как это сработало в финальной битве против лича.',
      video: { kind: 'demo', poster, name: '1080p · Русская озвучка' },
      comments: [
        { id: 'c1', authorId: 'u-al', authorName: 'Аларик фон Равен', authorRole: 'player', text: 'Пробовали это правило на прошлой неделе — напряжение в бою выросло в разы!', createdAt: ago(1), parentId: null },
        { id: 'c2', authorId: 'u-kat', authorName: 'Катерина Волкова', authorRole: 'dm', text: 'Рада, что зашло! Главное — давать игрокам шанс снять усталость коротким отдыхом.', createdAt: Date.now() - 40 * 60000, parentId: 'c1' },
      ] },
    { id: 'seed2', authorId: 'u-ivan', authorName: 'Иван Громов', authorRole: 'player', category: 'chars', createdAt: ago(26),
      title: 'Аларик фон Равен — Паладин Возмездия (5 ур.)', body: '', character: defaultCharacter(), comments: [] },
    { id: 'seed3', authorId: 'u-dm', authorName: 'Дмитрий Северный', authorRole: 'dm', category: 'players', createdAt: ago(3),
      title: 'Набор на мини-кампейн «Тени Баровии» (4–6 сессий)', body: '', meta: { system: 'D&D 5e', when: 'Пятница, 19:30 МСК', seats: 'Свободно мест: 2 из 4' }, comments: [] },
  ],
});

const me = () => { const p = profile.get(); return { authorId: session.get().user?.id ?? p.id, authorName: p.nickname, authorRole: p.role }; };
export const myId = () => session.get().user?.id ?? profile.get().id;

export async function refreshPosts() {
  if (!cloudEnabled) return;
  const list = await cloudLoadPosts<Post>();
  if (list) forum.set({ posts: list }, true);
}
export function watchForum() {
  void refreshPosts();
  const off = cloudWatchPosts(() => void refreshPosts());
  const iv = window.setInterval(() => void refreshPosts(), 30000);
  return () => { off(); clearInterval(iv); };
}

const persist = (p: Post) => { if (cloudEnabled) void cloudSavePost(p); };
export function createPost(d: Pick<Post, 'category' | 'title' | 'body'> & Partial<Pick<Post, 'video' | 'character' | 'meta'>>) {
  const p: Post = { id: uid(), createdAt: Date.now(), comments: [], ...me(), ...d };
  forum.set((s) => ({ posts: [p, ...s.posts] }), true);
  persist(p);
  return p;
}
export function deletePost(id: string) {
  forum.set((s) => ({ posts: s.posts.filter((p) => p.id !== id) }), true);
  if (cloudEnabled) void cloudDeletePost(id);
}
export function addComment(postId: string, text: string, parentId: string | null) {
  const c: Comment = { id: uid(), createdAt: Date.now(), text, parentId, ...me() };
  let updated: Post | undefined;
  forum.set((s) => ({ posts: s.posts.map((p) => (p.id === postId ? (updated = { ...p, comments: [...p.comments, c] }) : p)) }), true);
  if (updated) persist(updated);
}
