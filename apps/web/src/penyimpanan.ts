import { ATURAN_BAWAAN, type AturanJadwal, type CatatanPin } from '@panay/core';

// Sementara di perangkat saja. Setelah akun Supabase ada, ini disinkronkan ke server.
const K = {
  aturan: 'panay.aturan',
  provinsi: 'panay.provinsi',
  pin: 'panay.pin',
  suara: 'panay.suara',
  menit: (t: string) => `panay.menit.${t}`,
  bonus: (t: string) => `panay.bonus.${t}`,
  bintang: (paket: string) => `panay.tebak.${paket}`,
};

function baca<T>(kunci: string, cadangan: T): T {
  try {
    const teks = localStorage.getItem(kunci);
    return teks === null ? cadangan : (JSON.parse(teks) as T);
  } catch {
    return cadangan;
  }
}
const tulis = (kunci: string, nilai: unknown) => localStorage.setItem(kunci, JSON.stringify(nilai));

export const bacaAturan = (): AturanJadwal => ({ ...ATURAN_BAWAAN, ...baca<Partial<AturanJadwal>>(K.aturan, {}) });
export const simpanAturan = (a: AturanJadwal) => tulis(K.aturan, a);

export const bacaProvinsi = () => baca<string | null>(K.provinsi, null);
export const simpanProvinsi = (p: string | null) => tulis(K.provinsi, p);

export const bacaCatatanPin = () => baca<CatatanPin | null>(K.pin, null);
export const simpanCatatanPin = (c: CatatanPin) => tulis(K.pin, c);

export const bacaSuara = () => baca<boolean>(K.suara, true);
export const simpanSuara = (nyala: boolean) => tulis(K.suara, nyala);

export const bacaMenit = (t: string) => baca<number>(K.menit(t), 0);
export const tambahMenit = (t: string, m: number) => tulis(K.menit(t), bacaMenit(t) + m);

export const bacaBonus = (t: string) => baca<number>(K.bonus(t), 0);
export const tambahBonus = (t: string, m: number) => tulis(K.bonus(t), Math.min(240, bacaBonus(t) + m));

export const bacaBintang = (paket: string) => baca<number>(K.bintang(paket), 0);
/** Simpan bintang terbaik untuk paket ini. */
export const simpanBintang = (paket: string, b: number) => tulis(K.bintang(paket), Math.max(b, bacaBintang(paket)));
