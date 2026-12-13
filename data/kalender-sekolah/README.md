# Kalender libur sekolah

Satu berkas per tahun ajaran dan provinsi: `<tahun-ajaran>/<provinsi>.json`, misalnya `2026-2027/jawa-barat.json`.

Isinya rentang libur dari kalender pendidikan dinas pendidikan provinsi:

```json
{
  "tahunAjaran": "2026-2027",
  "provinsi": "jawa-barat",
  "sumber": "Kalender Pendidikan Provinsi ... (tautan resmi)",
  "liburSekolah": [
    { "mulai": "2026-12-21", "selesai": "2027-01-01", "nama": "Libur semester ganjil" }
  ]
}
```

Belum ada berkas di sini karena provinsi keluarga belum ditentukan. Selama kosong, aplikasi hanya membuka akhir pekan dan tanggal merah; orang tua tetap bisa membuka tanggal tertentu lewat dasbor.
