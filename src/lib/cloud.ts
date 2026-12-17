import { sb } from './supabase';
import { changeHooks, createStore, registry } from './store';

export interface CloudUser { id: string; email: string | null }
export const session = createStore<{ user: CloudUser | null; ready: boolean }>('session', { user: null, ready: false }, { persist: false });

let applyingRemote = false;

async function pullAll(uid: string) {
  if (!sb) return;
  const { data, error } = await sb.from('kv').select('key,value').eq('user_id', uid);
  if (error) { console.warn('[cloud] pull', error.message); return; }
  const remote = new Map((data ?? []).map((r: any) => [r.key as string, r.value]));
  applyingRemote = true;
  try {
    registry.forEach((st, k) => {
      if (!st.cloud) return;
      if (remote.has(k)) st.replace(remote.get(k) as any, true);
      else pushKey(uid, k, st.get()); // у пользователя ещё нет данных в облаке — заливаем локальные
    });
  } finally { applyingRemote = false; }
}

async function pushKey(uid: string, key: string, value: unknown) {
  if (!sb) return;
  const { error } = await sb.from('kv').upsert({ user_id: uid, key, value, updated_at: new Date().toISOString() });
  if (error) console.warn('[cloud] push', key, error.message);
}

const timers = new Map<string, number>();
changeHooks.push((key, value) => {
  const st = registry.get(key);
  const u = session.get().user;
  if (!sb || !u || !st?.cloud || applyingRemote) return;
  clearTimeout(timers.get(key));
  timers.set(key, window.setTimeout(() => pushKey(u.id, key, value), 1200));
});

export async function initCloud() {
  if (!sb) { session.set({ ready: true }, true); return; }
  const setUser = async (u: { id: string; email?: string | null } | null | undefined) => {
    session.set({ user: u ? { id: u.id, email: u.email ?? null } : null, ready: true }, true);
    if (u) await pullAll(u.id);
  };
  const { data } = await sb.auth.getSession();
  await setUser(data.session?.user);
  sb.auth.onAuthStateChange((_e, s) => { void setUser(s?.user); });
}

export async function signInGoogle() {
  if (!sb) throw new Error('no-supabase');
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } });
  if (error) throw error;
}
export async function signOut() { await sb?.auth.signOut(); session.set({ user: null }, true); }

/** Загрузка файла в Supabase Storage (bucket `media`). Возвращает публичный URL или null. */
export async function cloudUpload(blob: Blob, folder: string): Promise<string | null> {
  const u = session.get().user;
  if (!sb || !u) return null;
  const ext = (blob.type.split('/')[1] || 'bin').replace('+xml', '').replace('quicktime', 'mov');
  const path = `${u.id}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) { console.warn('[cloud] upload', error.message); return null; }
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}

/* ---------- форум (общая таблица posts) ---------- */
export async function cloudLoadPosts<T>(): Promise<T[] | null> {
  if (!sb) return null;
  const { data, error } = await sb.from('posts').select('data').order('created_at', { ascending: false }).limit(200);
  if (error) { console.warn('[cloud] posts', error.message); return null; }
  return (data ?? []).map((r: any) => r.data as T);
}
export async function cloudSavePost(post: { id: string; authorId: string; createdAt: number }) {
  const u = session.get().user;
  if (!sb || !u) return false;
  const { error } = await sb.from('posts').upsert({ id: post.id, author: u.id, data: post, created_at: new Date(post.createdAt).toISOString() });
  if (error) console.warn('[cloud] save post', error.message);
  return !error;
}
export async function cloudDeletePost(id: string) {
  if (!sb || !session.get().user) return;
  await sb.from('posts').delete().eq('id', id);
}
export function cloudWatchPosts(cb: () => void): () => void {
  if (!sb) return () => {};
  const ch = sb.channel('posts-feed').on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, cb).subscribe();
  return () => { void sb!.removeChannel(ch); };
}
