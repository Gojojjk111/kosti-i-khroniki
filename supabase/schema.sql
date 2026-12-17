-- «Кости и Хроники»: выполните в Supabase → SQL Editor.
-- Личные данные (лист, профиль, архив) — по пользователю
create table if not exists public.kv (
  user_id uuid not null references auth.users on delete cascade,
  key text not null, value jsonb not null, updated_at timestamptz default now(),
  primary key (user_id, key)
);
alter table public.kv enable row level security;
create policy "kv own" on public.kv for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Форум: читают все, пишет автор
create table if not exists public.posts (
  id text primary key, author uuid not null references auth.users on delete cascade,
  data jsonb not null, created_at timestamptz default now()
);
alter table public.posts enable row level security;
create policy "posts read" on public.posts for select using (true);
create policy "posts write own" on public.posts for insert with check (auth.uid() = author);
create policy "posts update" on public.posts for update using (true) with check (true); -- комментарии пишут все
create policy "posts delete own" on public.posts for delete using (auth.uid() = author);
alter publication supabase_realtime add table public.posts;

-- Файлы (карты, токены, видео)
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict do nothing;
create policy "media read" on storage.objects for select using (bucket_id = 'media');
create policy "media upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
