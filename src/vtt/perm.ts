export { broadcast } from '../lib/room';
import { isDM } from '../lib/room';
/** Туман и смена карты — только у мастера (в одиночном режиме вы сами себе мастер). */
export const canEditFog = () => isDM();
