import { createStore } from './store';
import { avatarFor, uid } from './util';

export type Role = 'player' | 'dm' | 'both';
export interface Profile {
  id: string; nickname: string; avatar: string | null; role: Role;
  systems: string; genres: string; style: string; experience: string; about: string;
  campaigns: number; oneshots: number;
}
export const profile = createStore<Profile>('profile', {
  id: uid(), nickname: 'Аларик_DM', avatar: null, role: 'both',
  systems: 'D&D 5e · Pathfinder 2e', genres: 'Тёмное фэнтези · Готика · Детектив', style: 'Отыгрыш 60% / Тактика 40%', experience: '6 лет за столом',
  about: 'Люблю живые миры с серыми моральными выборами, где последствия решений партии меняют политическую карту региона. Как мастер — готовлю авторские карты с туманом войны и атмосферный саундтрек; как игрок — предпочитаю паладинов, жрецов и харизматичных дипломатов.',
  campaigns: 4, oneshots: 19,
}, { cloud: true });

export const roleLabel = (r: Role) => (r === 'player' ? 'Игрок' : r === 'dm' ? 'Мастер' : 'Игрок и Мастер');
export const avatarOf = (p: Profile) => p.avatar || avatarFor(p.nickname);
