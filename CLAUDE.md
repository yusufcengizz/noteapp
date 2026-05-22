# Not Asistanı — MVP Spec (CLAUDE.md)

> Tüm notların tek bir yerde toplandığı, kullanıcı hesabı olan ve bir notun davet
> yoluyla birden fazla kişiyle paylaşılabildiği web uygulaması.

---

## 1. Amaç ve MVP Felsefesi

MVP'nin tek bir cümlelik testi: **"Giriş yap → not oluştur → bir arkadaşını davet et → arkadaşı o notu görsün/düzenlesin."**
Bu akış uçtan uca çalışıyorsa MVP tamamdır. Geri kalan her şey sonraki sürüm.

İsim önerisi: **Notlar** veya kısaca **Notup** (placeholder, sen karar ver).

---

## 2. Teknoloji Stack

| Katman        | Seçim                                      |
|---------------|--------------------------------------------|
| Framework     | Next.js 15 (App Router, Server Components)  |
| Dil           | TypeScript                                  |
| Veritabanı    | Supabase (Postgres + Auth + RLS)            |
| Stil          | Tailwind CSS 4                              |
| UI            | shadcn/ui + lucide-react                    |
| Form/Validasyon | react-hook-form + zod                     |
| Deploy        | Vercel                                      |

Realtime, e-posta bildirimi, mobil uygulama → **MVP dışı.**

---

## 3. MVP Kapsamı

### Dahil (yapılacak)
- E-posta + şifre ile **kayıt** ve **giriş** (Supabase Auth).
- Not **CRUD**: oluştur, listele, düzenle (başlık + içerik), sil.
- Kullanıcının "sahibi olduğu" ve "kendisiyle paylaşılan" notları tek panelde görmesi.
- Bir notu **e-posta ile davet** ederek paylaşma.
- Davet rolü: `viewer` (sadece okur) veya `editor` (düzenleyebilir).
- Davet edilen kullanıcının **bekleyen davetleri** görüp **kabul/ret** etmesi.
- Sahibin paylaşımı **geri alması** (collaborator silme).

### Hariç (sonraki sürüm)
- Klasör/etiket, arama, zengin metin editörü, dosya eki.
- Gerçek zamanlı eş zamanlı düzenleme.
- E-posta ile davet bildirimi gönderimi (davet sadece uygulama içinde görünür).
- Şifre sıfırlama, OAuth (Google vb.).

---

## 4. Veritabanı Şeması

```sql
-- profiles: auth.users ile 1-1, kullanıcının görünür bilgileri
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text unique not null,
  full_name   text,
  created_at  timestamptz default now()
);

-- notes: notun kendisi
create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  title       text not null default 'Başlıksız not',
  content     text default '',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- note_collaborators: bir nota erişimi olan (sahip dışındaki) kullanıcılar
create table public.note_collaborators (
  id          uuid primary key default gen_random_uuid(),
  note_id     uuid not null references public.notes(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null default 'viewer' check (role in ('viewer','editor')),
  created_at  timestamptz default now(),
  unique (note_id, user_id)
);

-- note_invitations: henüz kabul edilmemiş davetler
create table public.note_invitations (
  id            uuid primary key default gen_random_uuid(),
  note_id       uuid not null references public.notes(id) on delete cascade,
  invited_email text not null,
  invited_by    uuid not null references public.profiles(id) on delete cascade,
  role          text not null default 'viewer' check (role in ('viewer','editor')),
  status        text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at    timestamptz default now(),
  unique (note_id, invited_email)
);

create index on public.notes (owner_id);
create index on public.note_collaborators (user_id);
create index on public.note_invitations (lower(invited_email), status);
```

### Yeni kullanıcı için profil oluşturma trigger'ı

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

---

## 5. RLS Politikaları (kritik bölüm)

> **Dikkat:** `notes` politikası `note_collaborators`'a, `note_collaborators` politikası da
> `notes`'a bakarsa Postgres **infinite recursion** hatası verir. Çözüm: erişim kontrolünü
> `security definer` bir fonksiyona taşımak.

```sql
alter table public.profiles            enable row level security;
alter table public.notes               enable row level security;
alter table public.note_collaborators  enable row level security;
alter table public.note_invitations    enable row level security;

-- Recursion'ı kıran yardımcı fonksiyonlar (RLS'i bypass eder)
create or replace function public.can_read_note(_note_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from notes where id = _note_id and owner_id = auth.uid())
      or exists (select 1 from note_collaborators
                 where note_id = _note_id and user_id = auth.uid());
$$;

create or replace function public.can_edit_note(_note_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from notes where id = _note_id and owner_id = auth.uid())
      or exists (select 1 from note_collaborators
                 where note_id = _note_id and user_id = auth.uid() and role = 'editor');
$$;

create or replace function public.is_note_owner(_note_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from notes where id = _note_id and owner_id = auth.uid());
$$;

-- profiles: herkes profilleri okuyabilir (davet için e-posta araması gerekiyor),
-- sadece kendi profilini günceller
create policy "profiles okunur"   on profiles for select using (true);
create policy "profil guncelle"   on profiles for update using (id = auth.uid());

-- notes
create policy "not oku"     on notes for select using (public.can_read_note(id));
create policy "not olustur" on notes for insert with check (owner_id = auth.uid());
create policy "not guncelle"on notes for update using (public.can_edit_note(id));
create policy "not sil"     on notes for delete using (owner_id = auth.uid());

-- note_collaborators
create policy "collab oku"   on note_collaborators for select
  using (user_id = auth.uid() or public.is_note_owner(note_id));
create policy "collab ekle"  on note_collaborators for insert
  with check (public.is_note_owner(note_id));
create policy "collab sil"   on note_collaborators for delete
  using (user_id = auth.uid() or public.is_note_owner(note_id));

-- note_invitations
create policy "davet oku" on note_invitations for select
  using (public.is_note_owner(note_id)
         or lower(invited_email) = lower((select email from profiles where id = auth.uid())));
create policy "davet olustur" on note_invitations for insert
  with check (public.is_note_owner(note_id) and invited_by = auth.uid());
create policy "davet guncelle" on note_invitations for update
  using (lower(invited_email) = lower((select email from profiles where id = auth.uid()))
         or public.is_note_owner(note_id));
```

### Daveti kabul etme fonksiyonu

Kabul anında hem daveti `accepted` yapan hem de `note_collaborators` satırını ekleyen
tek bir RPC kullan — iki ayrı isteği client'tan koordine etmekten kurtarır:

```sql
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
```

---

## 6. Route Yapısı

```
/                     → giriş yapmışsa /dashboard'a, değilse /login'e yönlendir
/login                → giriş formu
/register             → kayıt formu
/dashboard            → not listesi (sahip olunan + paylaşılan), "Yeni not" butonu
/notes/[id]           → not detayı; editör erişimi varsa düzenlenebilir
/notes/[id]/share     → (modal veya sayfa) e-posta ile davet, collaborator listesi
/invitations          → bekleyen davetler, kabul/ret
```

Auth koruması: `middleware.ts` ile oturum kontrolü; oturumsuz kullanıcı korumalı
route'lardan `/login`'e yönlendirilir.

---

## 7. Klasör Yapısı

```
src/
  app/
    (auth)/login/page.tsx
    (auth)/register/page.tsx
    (app)/dashboard/page.tsx
    (app)/notes/[id]/page.tsx
    (app)/invitations/page.tsx
    layout.tsx
  components/
    ui/                 # shadcn bileşenleri
    note-card.tsx
    note-editor.tsx
    share-dialog.tsx
    invitation-list.tsx
  lib/
    supabase/
      client.ts         # tarayıcı client
      server.ts         # server component / action client
      middleware.ts     # session refresh helper
  middleware.ts
  types/database.ts     # supabase gen types
```

---

## 8. Yol Haritası (livestream bölümlerine göre)

**Faz 1 — İskelet & Auth**
- Next.js 15 + Tailwind + shadcn kurulumu, Supabase projesi.
- Şema + RLS migration'ları, `profiles` trigger'ı.
- Kayıt / giriş / çıkış, middleware koruması.

**Faz 2 — Not CRUD**
- Dashboard'da not listesi (server component ile fetch).
- Yeni not, not düzenleme (autosave veya kaydet butonu), not silme.
- `can_edit_note` mantığına göre salt-okunur / düzenlenebilir ayrımı.

**Faz 3 — Paylaşım**
- `share-dialog`: e-posta gir, rol seç, `note_invitations`'a kayıt.
- `/invitations` sayfası: bekleyen davetler, `accept_invitation` RPC ile kabul.
- Collaborator listesi + paylaşımı geri alma.

**Faz 4 — Cila & Deploy**
- Boş durum ekranları, hata/yükleniyor durumları, toast bildirimleri.
- Mobil uyum, temel SEO meta, Vercel'e deploy.

---

## 9. Ortam Değişkenleri

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

`service_role` anahtarı MVP'de **gerekmez** — tüm yetkilendirme RLS ile yapılıyor.

---

## 10. Bilinçli Sadeleştirmeler

- Davet, var olmayan bir e-postaya da gönderilebilir; kişi kayıt olup aynı e-posta ile
  giriş yapınca daveti `/invitations`'da görür. Ekstra trigger gerekmez.
- Davet e-postası **gönderilmez**; davet uygulama içinde görünür (MVP yeterli).
- Not içeriği düz metindir; zengin editör sonraki sürüm.
- Çakışan eş zamanlı düzenlemede "son yazan kazanır" — MVP için kabul edilebilir.
