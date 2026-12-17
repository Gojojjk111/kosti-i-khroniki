import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null → ключи не заданы, приложение работает в локальном режиме. */
export const sb: SupabaseClient | null = url && key ? createClient(url, key, { realtime: { params: { eventsPerSecond: 20 } } }) : null;
export const cloudEnabled = !!sb;
