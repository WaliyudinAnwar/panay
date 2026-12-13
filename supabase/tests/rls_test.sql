-- Uji RLS: keluarga A tidak bisa melihat atau mengubah data keluarga B.
\set ON_ERROR_STOP on
set client_min_messages = warning;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@contoh.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@contoh.test');

create temp table hasil (uji text, lulus boolean);
grant all on hasil to authenticated, anon;

-- Ortu A membuat keluarga; anak ditambahkan oleh service role (Edge Function).
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select public.buat_keluarga('Keluarga A') as fa \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.buat_keluarga('Keluarga B') as fb \gset
reset role;

set role service_role;
insert into public.children (family_id, nama_panggilan) values (:'fa', 'Adik A') returning id as ca \gset
insert into public.children (family_id, nama_panggilan) values (:'fb', 'Adik B') returning id as cb \gset
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

insert into hasil select 'A hanya melihat keluarganya', (select count(*) from public.families) = 1;
insert into hasil select 'A melihat anaknya', (select count(*) from public.children) = 1;
insert into hasil select 'aturan bawaan dibuat otomatis',
  (select hari_main = '{0,6}' and batas_menit_harian = 120 from public.schedule_rules where child_id = :'ca');
insert into hasil select 'A tidak melihat aturan anak B',
  (select count(*) from public.schedule_rules where child_id = :'cb') = 0;

-- Aturan tidak bisa diubah langsung dari klien (harus lewat PIN).
do $$ begin
  update public.schedule_rules set batas_menit_harian = 600;
  insert into hasil values ('klien tidak bisa ubah aturan', false);
exception when insufficient_privilege then
  insert into hasil values ('klien tidak bisa ubah aturan', true);
end $$;

-- PIN tidak terbaca.
do $$ begin
  perform * from public.family_pins;
  insert into hasil values ('PIN tidak terbaca klien', false);
exception when insufficient_privilege then
  insert into hasil values ('PIN tidak terbaca klien', true);
end $$;

-- Hanya kolom avatar yang bisa diubah.
update public.children set avatar = '{"warna":"hijau"}' where id = :'ca';
insert into hasil select 'A bisa ubah avatar anaknya', (select avatar->>'warna' = 'hijau' from public.children where id = :'ca');
do $$ begin
  update public.children set nama_panggilan = 'X';
  insert into hasil values ('nama anak tidak bisa diubah klien', false);
exception when insufficient_privilege then
  insert into hasil values ('nama anak tidak bisa diubah klien', true);
end $$;

-- Menit main: nilai terbesar menang.
select (current_date - 1)::text as kemarin \gset
select public.catat_menit_main(:'ca', :'kemarin', 30);
\set ON_ERROR_STOP off
select public.catat_menit_main(:'ca', (current_date + 30), 30);
\set ON_ERROR_STOP on
insert into hasil select 'tanggal masa depan ditolak',
  (select count(*) from public.play_days where tanggal > current_date + 1) = 0;
select public.catat_menit_main(:'ca', :'kemarin', 10);
insert into hasil select 'menit main tidak bisa dikurangi',
  (select menit_terpakai = 30 from public.play_days where child_id = :'ca' and tanggal = :'kemarin');

\set ON_ERROR_STOP off
select public.catat_menit_main(:'cb', :'kemarin', 5);
\set ON_ERROR_STOP on
reset role;
insert into hasil select 'A tidak bisa mencatat menit anak B',
  (select count(*) from public.play_days where child_id = :'cb') = 0;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

-- Progres: A bisa menulis untuk anaknya, tidak untuk anak B.
insert into public.progress (child_id, game, bintang) values (:'ca', 'tebak-gambar', 3);
\set ON_ERROR_STOP off
insert into public.progress (child_id, game, bintang) values (:'cb', 'tebak-gambar', 99);
\set ON_ERROR_STOP on
reset role;
insert into hasil select 'A tidak bisa menulis progres anak B',
  (select count(*) from public.progress where child_id = :'cb') = 0;

-- Anon tidak melihat apa pun.
set role anon;
do $$ begin
  perform * from public.children;
  insert into hasil values ('anon ditolak', false);
exception when insufficient_privilege then
  insert into hasil values ('anon ditolak', true);
end $$;
reset role;

select uji, case when lulus then 'LULUS' else 'GAGAL' end as status from hasil;
do $$ begin
  if exists (select 1 from hasil where not lulus) or (select count(*) from hasil) < 13 then
    raise exception 'ada uji RLS yang gagal';
  end if;
end $$;
