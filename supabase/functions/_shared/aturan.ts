// Pemeriksaan aturan jadwal di server. Sama dengan periksaAturan() di packages/core,
// ditambah pemetaan ke kolom tabel schedule_rules.

export interface AturanMasuk {
  zonaWaktu?: string;
  hariMainMingguan: number[];
  ikutTanggalMerah: boolean;
  ikutCutiBersama: boolean;
  ikutLiburSekolah: boolean;
  menitMulai: number;
  menitSelesai: number;
  batasMenitHarian: number;
  tanggalDibuka: string[];
  tanggalDitutup: string[];
}

const tanggalValid = (t: unknown): t is string =>
  typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && new Date(`${t}T00:00:00Z`).toISOString().slice(0, 10) === t;
const bulat = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;

export function periksaAturanMasuk(a: Partial<AturanMasuk>): string[] {
  const salah: string[] = [];
  if (!Array.isArray(a.hariMainMingguan) || a.hariMainMingguan.some((h) => !bulat(h, 0, 6))) salah.push('hari main harus 0–6');
  for (const k of ['ikutTanggalMerah', 'ikutCutiBersama', 'ikutLiburSekolah'] as const) {
    if (typeof a[k] !== 'boolean') salah.push(`${k} harus true/false`);
  }
  if (!bulat(a.menitMulai, 0, 1440) || !bulat(a.menitSelesai, 0, 1440)) salah.push('jam main tidak valid');
  else if (a.menitMulai! >= a.menitSelesai!) salah.push('jam mulai harus sebelum jam selesai');
  if (!bulat(a.batasMenitHarian, 0, 600)) salah.push('batas harian harus 0–600 menit');
  for (const k of ['tanggalDibuka', 'tanggalDitutup'] as const) {
    const isi = a[k];
    if (!Array.isArray(isi) || isi.length > 366 || !isi.every(tanggalValid)) salah.push(`${k} tidak valid`);
  }
  return salah;
}

export function keBaris(childId: string, a: AturanMasuk) {
  return {
    child_id: childId,
    hari_main: [...new Set(a.hariMainMingguan)].sort(),
    ikut_tanggal_merah: a.ikutTanggalMerah,
    ikut_cuti_bersama: a.ikutCutiBersama,
    ikut_libur_sekolah: a.ikutLiburSekolah,
    menit_mulai: a.menitMulai,
    menit_selesai: a.menitSelesai,
    batas_menit_harian: a.batasMenitHarian,
    tanggal_dibuka: [...new Set(a.tanggalDibuka)].sort(),
    tanggal_ditutup: [...new Set(a.tanggalDitutup)].sort(),
    updated_at: new Date().toISOString(),
  };
}
