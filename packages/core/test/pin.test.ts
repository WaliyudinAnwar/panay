import { describe, expect, it } from 'vitest';
import { PIN_BATAS_GAGAL, PIN_KUNCI_MS, buatCatatanPin, cobaPin, pinTerkunci, pinValid } from '../src';

const ITER = 1000; // cepat untuk tes
const T = 1_800_000_000_000;

describe('PIN', () => {
  it('validasi format', () => {
    expect(pinValid('1234')).toBe(true);
    expect(pinValid('123')).toBe(false);
    expect(pinValid('12a4')).toBe(false);
  });

  it('PIN benar diterima, salah ditolak, hash tidak menyimpan PIN', async () => {
    const c = await buatCatatanPin('2580', ITER);
    expect(JSON.stringify(c)).not.toContain('2580');
    expect((await cobaPin(c, '2580', T)).ok).toBe(true);
    const salah = await cobaPin(c, '0000', T);
    expect(salah).toMatchObject({ ok: false, sisaCoba: PIN_BATAS_GAGAL - 1 });
  });

  it('dua catatan untuk PIN sama punya garam berbeda', async () => {
    const a = await buatCatatanPin('1111', ITER);
    const b = await buatCatatanPin('1111', ITER);
    expect(a.hash).not.toBe(b.hash);
  });

  it('lima kali salah mengunci 15 menit, lalu bisa dicoba lagi', async () => {
    let c = await buatCatatanPin('2580', ITER);
    for (let i = 0; i < PIN_BATAS_GAGAL; i++) c = (await cobaPin(c, '9999', T)).catatan;
    expect(pinTerkunci(c, T)).toBe(true);
    // PIN benar pun ditolak selama terkunci
    expect((await cobaPin(c, '2580', T + 60_000)).ok).toBe(false);
    // Setelah 15 menit bisa lagi
    const lagi = await cobaPin(c, '2580', T + PIN_KUNCI_MS + 1);
    expect(lagi.ok).toBe(true);
    expect(lagi.catatan.terkunciSampai).toBeUndefined();
  });

  it('PIN benar mengembalikan hitungan gagal ke nol', async () => {
    let c = await buatCatatanPin('2580', ITER);
    c = (await cobaPin(c, '1111', T)).catatan;
    c = (await cobaPin(c, '1111', T)).catatan;
    expect(c.gagal).toBe(2);
    c = (await cobaPin(c, '2580', T)).catatan;
    expect(c.gagal).toBe(0);
  });
});
