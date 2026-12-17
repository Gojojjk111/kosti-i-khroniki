import { createStore } from './store';
import { defaultCharacter, type Character } from './dnd';

export const character = createStore<Character>('character', defaultCharacter(), { cloud: true });
export const patchChar = (p: Partial<Character>) => character.set(p);
