-- Panay Tahap 1: keluarga, anak, aturan jadwal, catatan main, progres, inventaris, pulau.
-- Prinsip: anak tidak punya akun. Orang tua masuk dengan email; perangkat anak memakai sesi orang tua.
-- Semua yang mengubah jadwal (aturan, bonus, data anak) hanya lewat Edge Function yang memeriksa PIN,
-- jadi klien hanya boleh MEMBACA tabel itu.

create extension if not exists pgcrypto;

-- ---------- Keluarga ----------
create table public.families (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 60),
  zona_waktu text not null default 'Asia/Jakarta'
    check (zona_waktu in ('Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Jayapura')),
  provinsi text,
  created_at timestamptz not null default now()
);

create table public.family_members (
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  peran text not null default 'ortu' check (peran in ('pemilik', 'ortu')),
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);
create index family_members_user_idx on public.family_members (user_id);

-- PIN dasbor. Tidak ada kebijakan RLS: hanya service role (Edge Function verify-pin) yang bisa membaca.
create table public.family_pins (
  family_id uuid primary key references public.families (id) on delete cascade,
  pin_hash text not null,
  gagal smallint not null default 0,
  terkunci_sampai timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------- Anak ----------
-- Hanya nama panggilan dan avatar. Tanpa nama lengkap, foto, atau tanggal lahir.
create table public.children (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  nama_panggilan text not null check (char_length(nama_panggilan) between 1 and 20),
  avatar jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index children_family_idx on public.children (family_id);

-- ---------- Jadwal ----------
-- Kolom sama dengan AturanJadwal di packages/core. Hari: 0 = Minggu … 6 = Sabtu.
create table public.schedule_rules (
  child_id uuid primary key references public.children (id) on delete cascade,
  hari_main smallint[] not null default '{0,6}' check (hari_main <@ '{0,1,2,3,4,5,6}'::smallint[]),
  ikut_tanggal_merah boolean not null default true,
  ikut_cuti_bersama boolean not null default true,
  ikut_libur_sekolah boolean not null default true,
  menit_mulai smallint not null default 420 check (menit_mulai between 0 and 1440),
  menit_selesai smallint not null default 1200 check (menit_selesai between 0 and 1440),
  batas_menit_harian smallint not null default 120 check (batas_menit_harian between 0 and 600),
  tanggal_dibuka date[] not null default '{}',
  tanggal_ditutup date[] not null default '{}',
  updated_at timestamptz not null default now(),
  check (menit_mulai < menit_selesai)
);

create table public.bonus_time (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  tanggal date not null,
  menit smallint not null check (menit between 1 and 240),
  diberi_oleh uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index bonus_time_child_tanggal_idx on public.bonus_time (child_id, tanggal);

create table public.play_days (
  child_id uuid not null references public.children (id) on delete cascade,
  tanggal date not null,
  menit_terpakai smallint not null default 0 check (menit_terpakai between 0 and 1440),
  updated_at timestamptz not null default now(),
  primary key (child_id, tanggal)
);

-- ---------- Game ----------
create table public.progress (
  child_id uuid not null references public.children (id) on delete cascade,
  game text not null check (game in ('tebak-gambar', 'nusantara')),
  data jsonb not null default '{}'::jsonb,
  bintang integer not null default 0 check (bintang >= 0),
  updated_at timestamptz not null default now(),
  primary key (child_id, game)
);

create table public.inventory (
  child_id uuid not null references public.children (id) on delete cascade,
  barang text not null check (char_length(barang) between 1 and 60),
  jumlah integer not null default 1 check (jumlah >= 0),
  updated_at timestamptz not null default now(),
  primary key (child_id, barang)
);

create table public.islands (
  child_id uuid primary key references public.children (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  versi integer not null default 1,
  updated_at timestamptz not null default now(),
  check (pg_column_size(data) < 200000)
);

-- ---------- Fungsi bantu RLS ----------
create or replace function public.is_family_member(fid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = fid and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_child_in_my_family(cid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.children c
    join public.family_members m on m.family_id = c.family_id
    where c.id = cid and m.user_id = (select auth.uid())
  );
$$;

-- Aturan bawaan otomatis dibuat untuk setiap anak baru.
create or replace function public.buat_aturan_bawaan()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.schedule_rules (child_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
create trigger children_aturan_bawaan after insert on public.children
  for each row execute function public.buat_aturan_bawaan();

-- Orang tua membuat keluarga; pembuatnya otomatis jadi pemilik.
create or replace function public.buat_keluarga(p_nama text, p_zona_waktu text default 'Asia/Jakarta')
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid;
begin
  if auth.uid() is null then
    raise exception 'harus masuk dulu';
  end if;
  insert into public.families (nama, zona_waktu) values (p_nama, p_zona_waktu) returning id into fid;
  insert into public.family_members (family_id, user_id, peran) values (fid, auth.uid(), 'pemilik');
  return fid;
end;
$$;

-- Sinkron menit main dari perangkat: nilai terbesar menang, jadi tidak bisa dikurangi dari klien.
create or replace function public.catat_menit_main(p_child uuid, p_tanggal date, p_menit integer)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  hasil integer;
begin
  if not public.is_child_in_my_family(p_child) then
    raise exception 'bukan anggota keluarga';
  end if;
  if p_tanggal > (now() at time zone 'Asia/Jayapura')::date then
    raise exception 'tanggal di masa depan';
  end if;
  insert into public.play_days (child_id, tanggal, menit_terpakai)
  values (p_child, p_tanggal, least(greatest(p_menit, 0), 1440))
  on conflict (child_id, tanggal) do update
    set menit_terpakai = greatest(public.play_days.menit_terpakai, excluded.menit_terpakai),
        updated_at = now()
  returning menit_terpakai into hasil;
  return hasil;
end;
$$;

-- ---------- RLS ----------
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.family_pins enable row level security;
alter table public.children enable row level security;
alter table public.schedule_rules enable row level security;
alter table public.bonus_time enable row level security;
alter table public.play_days enable row level security;
alter table public.progress enable row level security;
alter table public.inventory enable row level security;
alter table public.islands enable row level security;

-- Keluarga: anggota boleh membaca. Perubahan lewat buat_keluarga() atau Edge Function.
create policy families_baca on public.families for select to authenticated
  using ((select public.is_family_member(id)));

create policy family_members_baca on public.family_members for select to authenticated
  using ((select public.is_family_member(family_id)));

-- Data anak, aturan, bonus, catatan main: hanya baca (tulis lewat Edge Function ber-PIN / RPC).
create policy children_baca on public.children for select to authenticated
  using ((select public.is_family_member(family_id)));
create policy schedule_rules_baca on public.schedule_rules for select to authenticated
  using ((select public.is_child_in_my_family(child_id)));
create policy bonus_time_baca on public.bonus_time for select to authenticated
  using ((select public.is_child_in_my_family(child_id)));
create policy play_days_baca on public.play_days for select to authenticated
  using ((select public.is_child_in_my_family(child_id)));

-- Anak boleh mengganti avatarnya sendiri dari dalam game.
create policy children_ubah_avatar on public.children for update to authenticated
  using ((select public.is_family_member(family_id)))
  with check ((select public.is_family_member(family_id)));

-- Progres, inventaris, pulau: anggota keluarga bebas baca-tulis untuk anaknya.
create policy progress_semua on public.progress for all to authenticated
  using ((select public.is_child_in_my_family(child_id)))
  with check ((select public.is_child_in_my_family(child_id)));
create policy inventory_semua on public.inventory for all to authenticated
  using ((select public.is_child_in_my_family(child_id)))
  with check ((select public.is_child_in_my_family(child_id)));
create policy islands_semua on public.islands for all to authenticated
  using ((select public.is_child_in_my_family(child_id)))
  with check ((select public.is_child_in_my_family(child_id)));

-- ---------- Hak akses ----------
-- Pengunjung tanpa masuk (anon) tidak mendapat apa pun.
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;

revoke all on public.families, public.family_members, public.family_pins, public.children,
  public.schedule_rules, public.bonus_time, public.play_days from authenticated;
grant select on public.families, public.family_members, public.children,
  public.schedule_rules, public.bonus_time, public.play_days to authenticated;
grant update (avatar) on public.children to authenticated;
grant select, insert, update, delete on public.progress, public.inventory, public.islands to authenticated;

grant execute on function public.is_family_member(uuid), public.is_child_in_my_family(uuid),
  public.buat_keluarga(text, text), public.catat_menit_main(uuid, date, integer) to authenticated;
