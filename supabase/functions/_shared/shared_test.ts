import { assert, assertEquals } from 'jsr:@std/assert@1';
import { periksaAturanMasuk } from './aturan.ts';
import { buatCatatanPin, cobaPin } from './pin.ts';
import { dariKolom, keKolom } from './simpan-pin.ts';
import { UMUR_TOKEN_MS, bacaToken, buatToken } from './token.ts';

const RAHASIA = 'rahasia-uji-yang-panjangnya-lebih-dari-32-karakter';

Deno.test('token sah bisa dibaca', async () => {
  const t = await buatToken('keluarga-1', 'ortu-1', RAHASIA, 1000);
  assertEquals(await bacaToken(t, RAHASIA, 2000), { fid: 'keluarga-1', uid: 'ortu-1', exp: 1000 + UMUR_TOKEN_MS });
});

Deno.test('token kedaluwarsa ditolak', async () => {
  const t = await buatToken('k', 'u', RAHASIA, 1000);
  assertEquals(await bacaToken(t, RAHASIA, 1000 + UMUR_TOKEN_MS), null);
});

Deno.test('token diubah atau rahasia lain ditolak', async () => {
  const t = await buatToken('k', 'u', RAHASIA, 1000);
  const [badan, tanda] = t.split('.');
  const palsu = btoa(JSON.stringify({ fid: 'lain', uid: 'u', exp: 9e15 })).replace(/=+$/, '');
  assertEquals(await bacaToken(`${palsu}.${tanda}`, RAHASIA, 2000), null);
  assertEquals(await bacaToken(`${badan}.${tanda}`, RAHASIA + 'x', 2000), null);
  assertEquals(await bacaToken('sampah', RAHASIA, 2000), null);
});

Deno.test('catatan PIN bolak-balik lewat kolom database', async () => {
  const c = await buatCatatanPin('2580', 1000);
  const kembali = dariKolom({ ...keKolom(c), gagal: 0 });
  assert((await cobaPin(kembali, '2580', Date.now())).ok);
});

Deno.test('aturan dari dasbor diperiksa', () => {
  const sah = {
    hariMainMingguan: [0, 6],
    ikutTanggalMerah: true,
    ikutCutiBersama: true,
    ikutLiburSekolah: true,
    menitMulai: 420,
    menitSelesai: 1200,
    batasMenitHarian: 120,
    tanggalDibuka: ['2027-01-04'],
    tanggalDitutup: [],
  };
  assertEquals(periksaAturanMasuk(sah), []);
  assertEquals(periksaAturanMasuk({ ...sah, menitMulai: 1300 }).length, 1);
  assertEquals(periksaAturanMasuk({ ...sah, tanggalDibuka: ['2027-02-30'] }).length, 1);
  assertEquals(periksaAturanMasuk({}).length > 3, true);
});
