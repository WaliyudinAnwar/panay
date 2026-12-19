const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** "Sabtu, 2 Januari" */
export function sebutTanggal(t: string, denganTahun = false): string {
  const [th, bl, tg] = t.split('-').map(Number);
  const hari = new Date(Date.UTC(th!, bl! - 1, tg!)).getUTCDay();
  return `${NAMA_HARI[hari]}, ${tg} ${NAMA_BULAN[bl! - 1]}${denganTahun ? ` ${th}` : ''}`;
}

export const jam = (menit: number) =>
  `${String(Math.floor(menit / 60)).padStart(2, '0')}.${String(menit % 60).padStart(2, '0')}`;
