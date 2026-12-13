/** Tanggal kalender tanpa jam, format YYYY-MM-DD. */
export type Tanggal = string;

export interface HariLibur {
  tanggal: Tanggal;
  nama: string;
}

export interface RentangLibur {
  mulai: Tanggal;
  selesai: Tanggal;
  nama: string;
}

/** Semua data kalender yang dipakai logika jadwal. */
export interface DataKalender {
  liburNasional: HariLibur[];
  cutiBersama: HariLibur[];
  liburSekolah: RentangLibur[];
}

export const KALENDER_KOSONG: DataKalender = { liburNasional: [], cutiBersama: [], liburSekolah: [] };

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

export function tanggalValid(t: string): boolean {
  if (!POLA_TANGGAL.test(t)) return false;
  const d = new Date(`${t}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t;
}

/** Gabungkan beberapa berkas data (beberapa tahun libur, beberapa tahun ajaran). */
export function gabungKalender(...bagian: Partial<DataKalender>[]): DataKalender {
  return {
    liburNasional: bagian.flatMap((b) => b.liburNasional ?? []),
    cutiBersama: bagian.flatMap((b) => b.cutiBersama ?? []),
    liburSekolah: bagian.flatMap((b) => b.liburSekolah ?? []),
  };
}

export interface BagianWaktu {
  tanggal: Tanggal;
  /** 0 = Minggu, 6 = Sabtu */
  hari: number;
  /** Menit sejak tengah malam, 0–1439 */
  menit: number;
}

const HARI: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const pemformat = new Map<string, Intl.DateTimeFormat>();

/** Pecah waktu menjadi tanggal, hari, dan menit menurut zona waktu keluarga. */
export function bagianWaktu(waktu: Date, zonaWaktu: string): BagianWaktu {
  let f = pemformat.get(zonaWaktu);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zonaWaktu,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
    pemformat.set(zonaWaktu, f);
  }
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(waktu)) p[x.type] = x.value;
  return {
    tanggal: `${p.year}-${p.month}-${p.day}`,
    hari: HARI[p.weekday ?? ''] ?? 0,
    menit: Number(p.hour) * 60 + Number(p.minute),
  };
}

export function tambahHari(t: Tanggal, n: number): Tanggal {
  const d = new Date(`${t}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function hariDari(t: Tanggal): number {
  return new Date(`${t}T00:00:00Z`).getUTCDay();
}
