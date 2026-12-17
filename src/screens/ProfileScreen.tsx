import { useRef } from 'react';
import { Ico } from '../components/ui';
import { signInGoogle, signOut, session } from '../lib/cloud';
import { avatarOf, profile, type Profile, type Role } from '../lib/profile';
import { cloudEnabled } from '../lib/supabase';
import { toast } from '../lib/ui';
import { fileToSmallDataURL } from '../lib/util';

const ROLES: { id: Role; label: string }[] = [{ id: 'player', label: 'Игрок' }, { id: 'dm', label: 'Мастер (DM)' }, { id: 'both', label: 'Игрок и Мастер' }];
const CHIPS: { key: 'systems' | 'genres' | 'style' | 'experience'; label: string }[] = [
  { key: 'systems', label: 'Системы' }, { key: 'genres', label: 'Жанры' }, { key: 'style', label: 'Стиль' }, { key: 'experience', label: 'Опыт' },
];
const GoogleG = () => (
  <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.3 5.7c4.3-4 6.8-9.9 6.8-17.2z" /><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z" /><path fill="#34A853" d="M24 48c6.2 0 11.5-2 15.3-5.5l-7.3-5.7c-2 1.4-4.7 2.2-8 2.2-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
);

export function ProfileScreen() {
  const p = profile.use(), { user } = session.use(), file = useRef<HTMLInputElement>(null);
  const set = (x: Partial<Profile>) => profile.set(x);
  const adjust = (k: 'campaigns' | 'oneshots', d: number) => set({ [k]: Math.max(0, p[k] + d) } as Partial<Profile>);
  const google = async () => {
    if (!cloudEnabled) { toast('Supabase не подключён: добавьте ключи в .env — и вход через Google заработает'); return; }
    try { await signInGoogle(); } catch { toast('Не удалось начать вход через Google'); }
  };
  return (
    <main className="flex-1 w-full max-w-[1100px] mx-auto p-gutter-lg flex flex-col gap-gutter-lg">
      <section className="themed-panel p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-lg">
          <div className="flex flex-col items-center gap-gutter-xs">
            <img src={avatarOf(p)} alt="Аватар профиля" className="w-28 h-28 rounded-full object-cover shadow-lg" style={{ border: '3px solid var(--t-accent-2)' }} />
            <button type="button" onClick={() => file.current?.click()} className="themed-pill px-gutter-sm py-1 text-label-sm font-bold cursor-pointer">Сменить фото</button>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) set({ avatar: await fileToSmallDataURL(f, 256) }); }} />
          </div>
          <div className="min-w-0">
            <input className="sheet-input themed-font-head text-headline-lg font-bold" value={p.nickname} maxLength={32} onChange={(e) => set({ nickname: e.target.value })} aria-label="Имя в профиле" />
            {user ? (
              <div className="inline-flex items-center gap-1.5 themed-surface-2 px-gutter-sm py-1 mt-gutter-xs text-label-sm">
                <Ico n="verified_user" className="text-body-md" /><span>Привязан Google Аккаунт ({user.email})</span>
                <button type="button" onClick={() => signOut()} className="underline ml-1 cursor-pointer">Выйти</button>
              </div>
            ) : (
              <div className="mt-gutter-xs flex flex-col items-start gap-1">
                <button type="button" onClick={google} className="themed-btn-primary inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs text-label-sm font-bold cursor-pointer"><span className="bg-white rounded-full p-0.5 flex"><GoogleG /></span>Войти / Привязать Google Аккаунт</button>
                <span className="themed-muted text-label-sm">{cloudEnabled ? 'Вход синхронизирует профиль, лист и архив между устройствами.' : 'Сейчас данные хранятся только в этом браузере.'}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-gutter-xs">
          <span className="themed-muted text-label-sm uppercase tracking-wider font-bold">Роль за столом</span>
          <div role="group" aria-label="Переключатель роли" className="inline-flex p-1 rounded gap-1 themed-surface-2">
            {ROLES.map((r) => (
              <button key={r.id} type="button" onClick={() => set({ role: r.id })} className="px-gutter-sm py-1.5 rounded text-label-sm font-bold cursor-pointer"
                style={p.role === r.id ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : { backgroundColor: 'transparent', color: 'var(--t-text)' }}>{r.label}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        {([['campaigns', 'military_tech', 'Долгие истории', 'Сыграно кампейнов: '], ['oneshots', 'casino', 'Короткие приключения', 'Провёл / сыграл ваншотов: ']] as const).map(([k, icon, cap, label]) => (
          <div key={k} className="themed-panel p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-14 h-14 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)', border: '2px solid var(--t-accent-2)' }}><Ico n={icon} className="text-headline-md" /></div>
              <div>
                <div className="themed-muted text-label-sm uppercase tracking-wider">{cap}</div>
                <div className="themed-font-head text-title-lg font-bold">{label}<span className="themed-font-mono">{p[k]}</span></div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => adjust(k, -1)} className="themed-pill w-8 h-8 font-bold cursor-pointer" aria-label="Уменьшить">-</button>
              <button type="button" onClick={() => adjust(k, 1)} className="themed-pill w-8 h-8 font-bold cursor-pointer" aria-label="Увеличить">+</button>
            </div>
          </div>
        ))}
      </section>

      <section className="themed-panel p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="themed-font-head text-headline-md font-bold pb-gutter-xs" style={{ borderBottom: '1px solid var(--t-border-subtle)' }}>О себе в мире НРИ</h2>
        <div className="flex flex-wrap gap-gutter-xs">
          {CHIPS.map((c) => (
            <label key={c.key} className="themed-surface-2 px-gutter-sm py-1 text-label-sm font-bold flex items-center gap-1">
              <span>{c.label}:</span>
              <input className="sheet-input !w-auto font-bold" style={{ width: `${Math.max(p[c.key].length, 6) + 1}ch` }} value={p[c.key]} onChange={(e) => set({ [c.key]: e.target.value } as Partial<Profile>)} />
            </label>
          ))}
        </div>
        <textarea className="sheet-input text-body-lg leading-relaxed resize-y min-h-[110px]" value={p.about} placeholder="Расскажите о своём опыте, любимых сеттингах и стиле игры…" onChange={(e) => set({ about: e.target.value })} />
      </section>
    </main>
  );
}
