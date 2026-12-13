/** Selisih jam perangkat dengan server yang masih ditoleransi. */
export const TOLERANSI_JAM_MS = 5 * 60 * 1000;

export interface InputWaktu {
  /** Date.now() di perangkat. */
  perangkat: number;
  /** waktuServer − waktuPerangkat saat sinkron terakhir; undefined jika belum pernah/luring. */
  selisihServerMs?: number;
  /** Waktu terpercaya terbesar yang pernah dilihat (disimpan di perangkat). */
  terakhirDilihat?: number;
}

export interface WaktuTerpercaya {
  waktu: number;
  sumber: 'perangkat' | 'server';
  /** true jika jam perangkat mundur saat luring: kunci sampai daring lagi. */
  terkunci: boolean;
}

/** Cegah anak memajukan/memundurkan jam perangkat untuk membuka Panay. */
export function waktuTerpercaya({ perangkat, selisihServerMs, terakhirDilihat }: InputWaktu): WaktuTerpercaya {
  if (selisihServerMs !== undefined) {
    if (Math.abs(selisihServerMs) > TOLERANSI_JAM_MS)
      return { waktu: perangkat + selisihServerMs, sumber: 'server', terkunci: false };
    return { waktu: perangkat, sumber: 'perangkat', terkunci: false };
  }
  const mundur = terakhirDilihat !== undefined && perangkat < terakhirDilihat - TOLERANSI_JAM_MS;
  return { waktu: perangkat, sumber: 'perangkat', terkunci: mundur };
}

/** Menit terpakai dicatat di perangkat dan server; yang lebih besar dipakai. */
export function gabungMenitTerpakai(lokal: number, server: number | undefined): number {
  return Math.max(lokal, server ?? 0);
}
