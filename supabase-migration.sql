-- ============================================================
-- NOTUP — Full Migration (Supabase SQL Editor'a yapıştır, çalıştır)
-- ============================================================

-- 1. TABLOLAR
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text unique not null,
  full_name   text,
  created_at  timestamptz default now()
);

create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  title       text not null default 'Başlıksız not',
  content     text default '',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create table if not exists public.note_collaborators (
  id          uuid primary key default gen_random_uuid(),
  note_id     uuid not null references public.notes(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null default 'viewer' check (role in ('viewer','editor')),
  created_at  timestamptz default now(),
  unique (note_id, user_id)
);

create table if not exists public.note_invitations (
  id            uuid primary key default gen_random_uuid(),
  note_id       uuid not null references public.notes(id) on delete cascade,
  invited_email text not null,
  invited_by    uuid not null references public.profiles(id) on delete cascade,
  role          text not null default 'viewer' check (role in ('viewer','editor')),
  status        text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at    timestamptz default now(),
  unique (note_id, invited_email)
);

create index if not exists notes_owner_idx           on public.notes (owner_id);
create index if not exists collabs_user_idx          on public.note_collaborators (user_id);
create index if not exists invitations_email_idx     on public.note_invitations (lower(invited_email), status);

-- 2. YENİ KULLANICI PROFİL TRIGGER
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. RLS ETKİNLEŞTİR
alter table public.profiles           enable row level security;
alter table public.notes              enable row level security;
alter table public.note_collaborators enable row level security;
alter table public.note_invitations   enable row level security;

-- 4. YARDIMCI FONKSİYONLAR (recursion önler)
create or replace function public.can_read_note(_note_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from notes where id = _note_id and owner_id = auth.uid())
      or exists (select 1 from note_collaborators where note_id = _note_id and user_id = auth.uid());
$$;

create or replace function public.can_edit_note(_note_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from notes where id = _note_id and owner_id = auth.uid())
      or exists (select 1 from note_collaborators where note_id = _note_id and user_id = auth.uid() and role = 'editor');
$$;

create or replace function public.is_note_owner(_note_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from notes where id = _note_id and owner_id = auth.uid());
$$;

-- 5. RLS POLİTİKALARI
-- profiles
drop policy if exists "profiles okunur"  on profiles;
drop policy if exists "profil guncelle"  on profiles;
create policy "profiles okunur" on profiles for select using (true);
create policy "profil guncelle" on profiles for update using (id = auth.uid());

-- notes
drop policy if exists "not oku"      on notes;
drop policy if exists "not olustur"  on notes;
drop policy if exists "not guncelle" on notes;
drop policy if exists "not sil"      on notes;
create policy "not oku"      on notes for select using (public.can_read_note(id));
create policy "not olustur"  on notes for insert with check (owner_id = auth.uid());
create policy "not guncelle" on notes for update using (public.can_edit_note(id));
create policy "not sil"      on notes for delete using (owner_id = auth.uid());

-- note_collaborators
drop policy if exists "collab oku"  on note_collaborators;
drop policy if exists "collab ekle" on note_collaborators;
drop policy if exists "collab sil"  on note_collaborators;
create policy "collab oku"  on note_collaborators for select
  using (user_id = auth.uid() or public.is_note_owner(note_id));
create policy "collab ekle" on note_collaborators for insert
  with check (public.is_note_owner(note_id));
create policy "collab sil"  on note_collaborators for delete
  using (user_id = auth.uid() or public.is_note_owner(note_id));

-- note_invitations
drop policy if exists "davet oku"      on note_invitations;
drop policy if exists "davet olustur"  on note_invitations;
drop policy if exists "davet guncelle" on note_invitations;
create policy "davet oku" on note_invitations for select
  using (public.is_note_owner(note_id)
      or lower(invited_email) = lower((select email from profiles where id = auth.uid())));
create policy "davet olustur" on note_invitations for insert
  with check (public.is_note_owner(note_id) and invited_by = auth.uid());
create policy "davet guncelle" on note_invitations for update
  using (lower(invited_email) = lower((select email from profiles where id = auth.uid()))
      or public.is_note_owner(note_id));

-- 6. DAVET KABUL RPC
create or replace function public.accept_invitation(_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare inv record;
begin
  select * into inv from note_invitations where id = _invitation_id;
  if inv is null then raise exception 'Davet bulunamadı'; end if;
  if lower(inv.invited_email) <> lower((select email from profiles where id = auth.uid())) then
    raise exception 'Bu davet sana ait değil';
  end if;
  insert into note_collaborators (note_id, user_id, role)
  values (inv.note_id, auth.uid(), inv.role)
  on conflict (note_id, user_id) do update set role = excluded.role;
  update note_invitations set status = 'accepted' where id = _invitation_id;
end;
$$;
