// Periksa berkas data libur: format tanggal, urutan, tahun, dan tidak ada duplikat.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const POLA = /^\d{4}-\d{2}-\d{2}$/;
const sahih = (t) => POLA.test(t) && new Date(`${t}T00:00:00Z`).toISOString().slice(0, 10) === t;
let salah = 0;
const lapor = (f, m) => {
  console.error(`✗ ${f}: ${m}`);
  salah++;
};

const dir = 'data/libur';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const tahun = Number(f.replace('.json', ''));
  if (d.tahun !== tahun) lapor(f, `tahun ${d.tahun} tidak sama dengan nama berkas`);
  for (const daftar of ['liburNasional', 'cutiBersama']) {
    const isi = d[daftar] ?? [];
    const lihat = new Set();
    let sebelum = '';
    for (const { tanggal, nama } of isi) {
      if (!sahih(tanggal)) lapor(f, `${daftar}: tanggal tidak valid ${tanggal}`);
      if (!tanggal.startsWith(`${tahun}-`)) lapor(f, `${daftar}: ${tanggal} di luar tahun ${tahun}`);
      if (lihat.has(tanggal)) lapor(f, `${daftar}: ${tanggal} ganda`);
      if (tanggal < sebelum) lapor(f, `${daftar}: ${tanggal} tidak urut`);
      if (!nama) lapor(f, `${daftar}: ${tanggal} tanpa nama`);
      lihat.add(tanggal);
      sebelum = tanggal;
    }
  }
  console.log(`✓ ${f}: ${d.liburNasional.length} libur nasional, ${d.cutiBersama.length} cuti bersama`);
}
process.exit(salah ? 1 : 0);
