# Supabase untuk Panay

## Isi

- `migrations/`: skema database dan aturan RLS.
- `functions/server-time`: jam server untuk pengaman jam di perangkat (tanpa login).
- `functions/verify-pin`: cek PIN dasbor (5 kali salah = kunci 15 menit) dan terbitkan token 15 menit; juga membuat atau mengganti PIN.
- `functions/update-rules`: semua perubahan dari dasbor (aturan jadwal, bonus waktu, tambah/hapus anak, provinsi). Wajib membawa token dari verify-pin.
- `tests/`: uji RLS di Postgres biasa (`scripts/uji-rls.sh`).

PIN disimpan sebagai PBKDF2-SHA256 (210.000 iterasi, garam acak) dan tidak pernah terbaca oleh aplikasi.

## Memasang (setelah akun Supabase dibuat oleh orang tua)

```bash
npx supabase login
npx supabase link --project-ref <ref-proyek>
npx supabase db push
npx supabase secrets set DASBOR_RAHASIA="$(openssl rand -base64 48)"
npx supabase functions deploy server-time verify-pin update-rules
```

`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sudah diisi otomatis oleh Supabase untuk Edge Functions. Jangan pernah menaruh service role key di aplikasi web.
