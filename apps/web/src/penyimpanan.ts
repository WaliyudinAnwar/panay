import { ATURAN_BAWAAN, type AturanJadwal } from '@panay/core';

// Sementara di perangkat saja. Tahap berikutnya disinkronkan dengan Supabase.
const KUNCI_ATURAN = 'panay.aturan';
const kunciMenit = (tanggal: string) => `panay.menit.${tanggal}`;

export function bacaAturan(): AturanJadwal {
  try {
    const teks = localStorage.getItem(KUNCI_ATURAN);
    return teks ? { ...ATURAN_BAWAAN, ...(JSON.parse(teks) as Partial<AturanJadwal>) } : ATURAN_BAWAAN;
  } catch {
    return ATURAN_BAWAAN;
  }
}

export function bacaMenit(tanggal: string): number {
  return Number(localStorage.getItem(kunciMenit(tanggal)) ?? 0) || 0;
}

export function tambahMenit(tanggal: string, menit: number): number {
  const baru = bacaMenit(tanggal) + menit;
  localStorage.setItem(kunciMenit(tanggal), String(baru));
  return baru;
}
