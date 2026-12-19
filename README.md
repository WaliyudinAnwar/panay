# Panay

Dunia main anak (6–12 tahun) yang gratis total: tanpa iklan, tanpa pembelian dalam aplikasi.
Panay hanya buka di akhir pekan, tanggal merah, dan libur sekolah. Orang tua bisa mengubah jadwal lewat dasbor ber-PIN.

## Isi repo

| Folder | Isi |
| --- | --- |
| `apps/web` | Aplikasi PWA (React + Vite): beranda buka/tidur sesuai jadwal, game Tebak Gambar dengan narator suara, gerbang orang tua (soal hitungan + PIN), dan dasbor jadwal. |
| `packages/core` | Logika jadwal (`bolehMain`, `hariMainBerikutnya`, `periksaAturan`), pengaman jam (`waktuTerpercaya`), dan PIN (`cobaPin`), lengkap dengan tes. |
| `packages/game-tebak` | Logika Tebak Gambar: membuat sesi soal, pengecoh, dan bintang. |
| `content/tebak-gambar` | Paket soal Tebak Gambar (JSON): hewan, buah, kendaraan. |
| `data/libur` | Libur nasional dan cuti bersama per tahun, dari SKB 3 Menteri. |
| `data/kalender-sekolah` | Libur sekolah per provinsi (format ada di README folder itu). |
| `supabase/migrations` | Skema database Tahap 1 dengan Row Level Security. |
| `supabase/functions` | Edge Functions: `server-time`, `verify-pin`, `update-rules`. Lihat `supabase/README.md`. |
| `supabase/tests` | Uji RLS yang bisa dijalankan di Postgres biasa. |

## Urutan aturan jadwal

Yang pertama cocok menang:

1. Tanggal yang ditutup orang tua: tutup.
2. Tanggal yang dibuka orang tua: buka.
3. Tanggal merah (jika diaktifkan): buka.
4. Cuti bersama (jika diaktifkan): buka.
5. Libur sekolah provinsi (jika diaktifkan): buka.
6. Hari main mingguan (bawaan Sabtu dan Minggu): buka.
7. Selain itu: hari sekolah, tutup.

Setelah itu jam harus di dalam jam main (bawaan 07.00–20.00) dan menit terpakai di bawah batas harian (bawaan 120 menit, ditambah bonus dari orang tua).

## Menjalankan

```bash
pnpm install
pnpm test        # tes logika jadwal
pnpm dev         # buka aplikasi di http://localhost:5173
pnpm build
pnpm cek-data    # periksa berkas data libur
DATABASE_URL=postgres://... scripts/uji-rls.sh   # uji migrasi + RLS di Postgres kosong
```

Butuh Node 22 dan pnpm 10.

## Status data

Sampai akun Supabase dibuat, aturan jadwal, PIN, menit main, dan bintang disimpan di perangkat (localStorage). Narator memakai suara sintetis bawaan perangkat (Web Speech API), jadi gratis.

## Biaya

Semua memakai paket gratis: Cloudflare Pages (hosting), Supabase Free (database dan login orang tua), GitHub Actions (CI, gratis untuk repo publik).
