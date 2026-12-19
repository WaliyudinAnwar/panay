import { type DataKalender, type RentangLibur, gabungKalender } from '@panay/core';
import libur2026 from '../../../data/libur/2026.json';
import libur2027 from '../../../data/libur/2027.json';

interface BerkasSekolah {
  tahunAjaran: string;
  provinsi: string;
  liburSekolah: RentangLibur[];
}

// Semua kalender sekolah yang ada di repo ikut dibundel; cukup tambah berkas JSON baru.
const berkasSekolah = Object.values(
  import.meta.glob<BerkasSekolah>('../../../data/kalender-sekolah/*/*.json', { eager: true, import: 'default' }),
);

export const PROVINSI_TERSEDIA = [...new Set(berkasSekolah.map((b) => b.provinsi))].sort();

export function kalenderUntuk(provinsi: string | null): DataKalender {
  const sekolah = provinsi ? berkasSekolah.filter((b) => b.provinsi === provinsi) : [];
  return gabungKalender(libur2026, libur2027, ...sekolah);
}
