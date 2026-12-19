import { describe, expect, it } from 'vitest';
import buah from '../../../content/tebak-gambar/buah.json';
import hewan from '../../../content/tebak-gambar/hewan.json';
import kendaraan from '../../../content/tebak-gambar/kendaraan.json';
import { JUMLAH_PILIHAN, SOAL_PER_SESI, type PaketTebak, buatAcak, buatSesi, hitungBintang, periksaPaket } from '../src';

const semua: PaketTebak[] = [hewan, buah, kendaraan];

describe('paket konten', () => {
  it.each(semua.map((p) => [p.id, p]))('%s valid', (_id, p) => {
    expect(periksaPaket(p as PaketTebak)).toEqual([]);
  });
});

describe('buatSesi', () => {
  it('5 soal, kartu tidak berulang, 3 pilihan berbeda termasuk jawaban', () => {
    for (let benih = 1; benih <= 50; benih++) {
      const sesi = buatSesi(hewan, buatAcak(benih));
      expect(sesi).toHaveLength(SOAL_PER_SESI);
      expect(new Set(sesi.map((s) => s.kartu.id)).size).toBe(SOAL_PER_SESI);
      for (const s of sesi) {
        expect(s.pilihan).toHaveLength(JUMLAH_PILIHAN);
        expect(new Set(s.pilihan).size).toBe(JUMLAH_PILIHAN);
        expect(s.pilihan).toContain(s.kartu.jawaban);
      }
    }
  });

  it('posisi jawaban benar tersebar, tidak selalu di tempat yang sama', () => {
    const posisi = new Set<number>();
    for (let benih = 1; benih <= 30; benih++) {
      for (const s of buatSesi(buah, buatAcak(benih))) posisi.add(s.pilihan.indexOf(s.kartu.jawaban));
    }
    expect(posisi).toEqual(new Set([0, 1, 2]));
  });

  it('benih sama menghasilkan sesi sama', () => {
    expect(buatSesi(kendaraan, buatAcak(7))).toEqual(buatSesi(kendaraan, buatAcak(7)));
  });

  it('menolak paket terlalu kecil', () => {
    expect(() => buatSesi({ ...hewan, kartu: hewan.kartu.slice(0, 2) }, buatAcak(1))).toThrow();
  });
});

describe('hitungBintang', () => {
  it.each([
    [0, 3],
    [1, 3],
    [2, 2],
    [3, 2],
    [4, 1],
    [20, 1],
  ])('%i salah = %i bintang', (salah, bintang) => expect(hitungBintang(salah)).toBe(bintang));
});
