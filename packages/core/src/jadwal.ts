import { type DataKalender, type Tanggal, bagianWaktu, hariDari, tambahHari, tanggalValid } from './kalender';

/** Aturan jadwal satu anak. Disimpan di tabel schedule_rules dan di perangkat. */
export interface AturanJadwal {
  zonaWaktu: string;
  /** Hari main mingguan, 0 = Minggu … 6 = Sabtu */
  hariMainMingguan: number[];
  ikutTanggalMerah: boolean;
  ikutCutiBersama: boolean;
  ikutLiburSekolah: boolean;
  /** Jam main, dalam menit sejak tengah malam. Bawaan 07.00–20.00. */
  menitMulai: number;
  menitSelesai: number;
  batasMenitHarian: number;
  /** Tanggal yang dibuka orang tua di luar aturan biasa. */
  tanggalDibuka: Tanggal[];
  /** Tanggal yang ditutup orang tua. Menang atas semua aturan lain. */
  tanggalDitutup: Tanggal[];
}

/** Bawaan sesuai permintaan awal: akhir pekan, tanggal merah, dan libur sekolah. */
export const ATURAN_BAWAAN: AturanJadwal = {
  zonaWaktu: 'Asia/Jakarta',
  hariMainMingguan: [0, 6],
  ikutTanggalMerah: true,
  ikutCutiBersama: true,
  ikutLiburSekolah: true,
  menitMulai: 7 * 60,
  menitSelesai: 20 * 60,
  batasMenitHarian: 120,
  tanggalDibuka: [],
  tanggalDitutup: [],
};

export type SumberHariMain = 'dibuka-ortu' | 'tanggal-merah' | 'cuti-bersama' | 'libur-sekolah' | 'hari-mingguan';
export type AlasanTutup = 'ditutup-ortu' | 'hari-sekolah' | 'belum-jam-main' | 'lewat-jam-main' | 'waktu-habis';

export type JenisHari =
  | { main: true; sumber: SumberHariMain; nama?: string }
  | { main: false; alasan: 'ditutup-ortu' | 'hari-sekolah' };

/**
 * Urutan keputusan (yang pertama cocok menang):
 * 1. ditutup orang tua, 2. dibuka orang tua, 3. tanggal merah, 4. cuti bersama,
 * 5. libur sekolah, 6. hari main mingguan, 7. selain itu hari sekolah.
 */
export function jenisHari(aturan: AturanJadwal, kalender: DataKalender, tanggal: Tanggal): JenisHari {
  if (aturan.tanggalDitutup.includes(tanggal)) return { main: false, alasan: 'ditutup-ortu' };
  if (aturan.tanggalDibuka.includes(tanggal)) return { main: true, sumber: 'dibuka-ortu' };
  if (aturan.ikutTanggalMerah) {
    const l = kalender.liburNasional.find((x) => x.tanggal === tanggal);
    if (l) return { main: true, sumber: 'tanggal-merah', nama: l.nama };
  }
  if (aturan.ikutCutiBersama) {
    const c = kalender.cutiBersama.find((x) => x.tanggal === tanggal);
    if (c) return { main: true, sumber: 'cuti-bersama', nama: c.nama };
  }
  if (aturan.ikutLiburSekolah) {
    const s = kalender.liburSekolah.find((r) => r.mulai <= tanggal && tanggal <= r.selesai);
    if (s) return { main: true, sumber: 'libur-sekolah', nama: s.nama };
  }
  if (aturan.hariMainMingguan.includes(hariDari(tanggal))) return { main: true, sumber: 'hari-mingguan' };
  return { main: false, alasan: 'hari-sekolah' };
}

export interface HasilJadwal {
  boleh: boolean;
  tanggal: Tanggal;
  sumber?: SumberHariMain;
  namaLibur?: string;
  alasan?: AlasanTutup;
  /** Sisa menit main hari ini (0 jika tidak boleh main). */
  sisaMenit: number;
}

/** Apakah anak boleh main sekarang? */
export function bolehMain(
  aturan: AturanJadwal,
  kalender: DataKalender,
  sekarang: Date,
  menitTerpakai: number,
  bonusMenit = 0,
): HasilJadwal {
  const w = bagianWaktu(sekarang, aturan.zonaWaktu);
  const j = jenisHari(aturan, kalender, w.tanggal);
  if (!j.main) return { boleh: false, tanggal: w.tanggal, alasan: j.alasan, sisaMenit: 0 };
  const dasar = { tanggal: w.tanggal, sumber: j.sumber, ...(j.nama ? { namaLibur: j.nama } : {}) };
  if (w.menit < aturan.menitMulai) return { ...dasar, boleh: false, alasan: 'belum-jam-main', sisaMenit: 0 };
  if (w.menit >= aturan.menitSelesai) return { ...dasar, boleh: false, alasan: 'lewat-jam-main', sisaMenit: 0 };
  const kuota = aturan.batasMenitHarian + Math.max(0, bonusMenit);
  const sisaKuota = kuota - Math.max(0, menitTerpakai);
  if (sisaKuota <= 0) return { ...dasar, boleh: false, alasan: 'waktu-habis', sisaMenit: 0 };
  // Sisa tidak boleh melewati jam tutup.
  const sisaMenit = Math.min(sisaKuota, aturan.menitSelesai - w.menit);
  return { ...dasar, boleh: true, sisaMenit };
}

export interface HariMainBerikutnya {
  tanggal: Tanggal;
  sumber: SumberHariMain;
  nama?: string;
}

/** Untuk layar "Panay sedang tidur": kapan bisa main lagi? */
export function hariMainBerikutnya(
  aturan: AturanJadwal,
  kalender: DataKalender,
  sekarang: Date,
  batasHari = 366,
): HariMainBerikutnya | null {
  const w = bagianWaktu(sekarang, aturan.zonaWaktu);
  const mulai = w.menit < aturan.menitMulai ? 0 : 1;
  for (let i = mulai; i <= batasHari; i++) {
    const t = tambahHari(w.tanggal, i);
    const j = jenisHari(aturan, kalender, t);
    if (j.main) return { tanggal: t, sumber: j.sumber, ...(j.nama ? { nama: j.nama } : {}) };
  }
  return null;
}

/** Periksa aturan dari dasbor sebelum disimpan. Mengembalikan daftar kesalahan (kosong = valid). */
export function periksaAturan(a: AturanJadwal): string[] {
  const salah: string[] = [];
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: a.zonaWaktu });
  } catch {
    salah.push('zona waktu tidak dikenal');
  }
  if (a.hariMainMingguan.some((h) => !Number.isInteger(h) || h < 0 || h > 6)) salah.push('hari main harus 0–6');
  const menitOk = (m: number) => Number.isInteger(m) && m >= 0 && m <= 1440;
  if (!menitOk(a.menitMulai) || !menitOk(a.menitSelesai)) salah.push('jam main tidak valid');
  else if (a.menitMulai >= a.menitSelesai) salah.push('jam mulai harus sebelum jam selesai');
  if (!Number.isInteger(a.batasMenitHarian) || a.batasMenitHarian < 0 || a.batasMenitHarian > 600)
    salah.push('batas harian harus 0–600 menit');
  for (const t of [...a.tanggalDibuka, ...a.tanggalDitutup]) {
    if (!tanggalValid(t)) salah.push(`tanggal tidak valid: ${t}`);
  }
  return salah;
}
