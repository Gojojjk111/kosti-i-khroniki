import { Ico } from './ui';
import { goTab, setTheme, themeStore, ui, type Tab, type Theme } from '../lib/ui';
import { avatarOf, profile } from '../lib/profile';

const NAV: { tab: Tab; icon: string; label: string }[] = [
  { tab: 'table', icon: 'map', label: 'Игровой стол' },
  { tab: 'sheet', icon: 'assignment_ind', label: 'Лист персонажа' },
  { tab: 'archive', icon: 'photo_library', label: 'Архив медиа' },
  { tab: 'forum', icon: 'forum', label: 'Сообщество и Форум' },
  { tab: 'profile', icon: 'person', label: 'Профиль' },
];
const THEMES: { id: Theme; icon: string; label: string }[] = [
  { id: 'medieval', icon: 'history_edu', label: 'Свиток' },
  { id: 'cyberpunk', icon: 'bolt', label: 'Неон' },
  { id: 'horror', icon: 'skull', label: 'Череп' },
];

export function Header() {
  const { tab } = ui.use(), { theme } = themeStore.use(), p = profile.use();
  return (
    <header className="themed-header sticky top-0 z-40 h-[60px] px-gutter-md flex items-center justify-between gap-gutter-md">
      <div className="flex items-center gap-gutter-md min-w-0">
        <div className="flex items-center gap-gutter-sm shrink-0">
          <svg className="w-7 h-7 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <polygon points="16,2 29,9.5 29,22.5 16,30 3,22.5 3,9.5" stroke="var(--t-accent-2)" strokeWidth="1.75" fill="var(--t-accent)" fillOpacity="0.22" />
            <polygon points="16,2 24,16 16,30 8,16" stroke="var(--t-accent-2)" strokeWidth="1.2" fill="none" />
            <line x1="3" y1="9.5" x2="29" y2="9.5" stroke="var(--t-accent-2)" strokeWidth="1" />
            <line x1="3" y1="22.5" x2="29" y2="22.5" stroke="var(--t-accent-2)" strokeWidth="1" />
          </svg>
          <span className="themed-font-head text-title-lg font-bold tracking-wide whitespace-nowrap" style={{ color: 'var(--t-text-inv)' }}>Кости и Хроники</span>
        </div>
        <nav aria-label="Основные разделы" className="flex items-center gap-gutter-xs overflow-x-auto">
          {NAV.map((n) => {
            const active = tab === n.tab;
            return (
              <button key={n.tab} type="button" onClick={() => goTab(n.tab)} aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded text-label-sm font-bold whitespace-nowrap cursor-pointer ${active ? '' : 'hover:opacity-90'}`}
                style={active ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)', border: '1px solid var(--t-accent-2)' } : { color: '#E8DEC4', border: '1px solid transparent' }}>
                <Ico n={n.icon} className="text-title-md" /><span>{n.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      <div className="flex items-center gap-gutter-md shrink-0">
        <div role="group" aria-label="Переключатель тем" className="inline-flex items-center p-gutter-xs rounded gap-gutter-xs" style={{ backgroundColor: 'rgba(0,0,0,0.3)', border: '1px solid var(--t-border-subtle)' }}>
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setTheme(t.id)} className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded text-label-sm font-bold cursor-pointer"
                style={active ? { backgroundColor: 'var(--t-accent)', color: 'var(--t-accent-text)' } : { color: '#E8DEC4' }}>
                <Ico n={t.icon} className="text-body-md" /><span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <button type="button" title="Профиль игрока" onClick={() => goTab('profile')} className="shrink-0 cursor-pointer">
          <img src={avatarOf(p)} alt="Аватар пользователя" className="w-9 h-9 rounded-full object-cover" style={{ border: '2px solid var(--t-accent-2)' }} />
        </button>
      </div>
    </header>
  );
}
