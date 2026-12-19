import type { PaketTebak } from '@panay/game-tebak';
import buah from '../../../content/tebak-gambar/buah.json';
import hewan from '../../../content/tebak-gambar/hewan.json';
import kendaraan from '../../../content/tebak-gambar/kendaraan.json';

export const PAKET_TEBAK: { paket: PaketTebak; warna: string }[] = [
  { paket: hewan, warna: '#7ed957' },
  { paket: buah, warna: '#ffc93c' },
  { paket: kendaraan, warna: '#6fb8ff' },
];
