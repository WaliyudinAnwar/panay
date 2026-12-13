import { describe, expect, it } from 'vitest';
import libur2027 from '../../../data/libur/2027.json';
import {
  ATURAN_BAWAAN,
  type AturanJadwal,
  bolehMain,
  gabungKalender,
  hariMainBerikutnya,
  jenisHari,
  periksaAturan,
} from '../src';

const kalender = gabungKalender(libur2027, {
  liburSekolah: [{ mulai: '2027-06-28', selesai: '2027-07-10', nama: 'Libur kenaikan kelas' }],
});
const aturan = (ubah: Partial<AturanJadwal> = {}): AturanJadwal => ({ ...ATURAN_BAWAAN, ...ubah });
/** Jam WIB */
const wib = (tanggal: string, jam = '10:00') => new Date(`${tanggal}T${jam}:00+07:00`);

describe('jenisHari dengan aturan bawaan', () => {
  it.each([
    ['2027-01-01', true, 'tanggal-merah'], // Jumat, Tahun Baru
    ['2027-01-02', true, 'hari-mingguan'], // Sabtu
    ['2027-01-03', true, 'hari-mingguan'], // Minggu
    ['2027-01-04', false, 'hari-sekolah'], // Senin biasa
    ['2027-03-09', true, 'cuti-bersama'], // Selasa, cuti bersama Idul Fitri
    ['2027-03-10', true, 'tanggal-merah'], // Rabu, Idul Fitri
    ['2027-03-16', false, 'hari-sekolah'], // Selasa sesudah cuti bersama
    ['2027-06-30', true, 'libur-sekolah'], // Rabu, libur kenaikan kelas
    ['2027-07-12', false, 'hari-sekolah'], // Senin, sekolah mulai lagi
    ['2027-12-26', true, 'tanggal-merah'], // Minggu tetapi tanggal merah lebih dulu
  ])('%s main=%s (%s)', (tanggal, main, jenis) => {
    const j = jenisHari(ATURAN_BAWAAN, kalender, tanggal);
    expect(j.main).toBe(main);
    expect(j.main ? j.sumber : j.alasan).toBe(jenis);
  });

  it('memberi nama libur', () => {
    expect(jenisHari(ATURAN_BAWAAN, kalender, '2027-08-17')).toEqual({
      main: true,
      sumber: 'tanggal-merah',
      nama: 'Proklamasi Kemerdekaan',
    });
  });
});

describe('aturan orang tua', () => {
  it('tanggal ditutup menang atas tanggal merah dan akhir pekan', () => {
    const a = aturan({ tanggalDitutup: ['2027-01-01', '2027-01-02'] });
    expect(jenisHari(a, kalender, '2027-01-01')).toEqual({ main: false, alasan: 'ditutup-ortu' });
    expect(jenisHari(a, kalender, '2027-01-02')).toEqual({ main: false, alasan: 'ditutup-ortu' });
  });

  it('tanggal dibuka membuka hari sekolah', () => {
    const a = aturan({ tanggalDibuka: ['2027-01-04'] });
    expect(jenisHari(a, kalender, '2027-01-04')).toEqual({ main: true, sumber: 'dibuka-ortu' });
  });

  it('tanggal ditutup menang atas tanggal dibuka', () => {
    const a = aturan({ tanggalDibuka: ['2027-01-04'], tanggalDitutup: ['2027-01-04'] });
    expect(jenisHari(a, kalender, '2027-01-04').main).toBe(false);
  });

  it('bisa mematikan tanggal merah, cuti bersama, dan libur sekolah', () => {
    const a = aturan({ ikutTanggalMerah: false, ikutCutiBersama: false, ikutLiburSekolah: false });
    expect(jenisHari(a, kalender, '2027-01-01').main).toBe(false); // Jumat
    expect(jenisHari(a, kalender, '2027-03-09').main).toBe(false);
    expect(jenisHari(a, kalender, '2027-06-30').main).toBe(false);
    expect(jenisHari(a, kalender, '2027-01-02').main).toBe(true); // Sabtu tetap
  });

  it('hari main mingguan bisa diubah (misal tambah Rabu)', () => {
    const a = aturan({ hariMainMingguan: [0, 3, 6] });
    expect(jenisHari(a, kalender, '2027-01-06')).toEqual({ main: true, sumber: 'hari-mingguan' });
  });
});

describe('bolehMain: jam dan batas harian', () => {
  it('boleh main Sabtu pukul 10.00, sisa 120 menit', () => {
    expect(bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-02'), 0)).toEqual({
      boleh: true,
      tanggal: '2027-01-02',
      sumber: 'hari-mingguan',
      sisaMenit: 120,
    });
  });

  it('belum jam main sebelum 07.00', () => {
    const h = bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-02', '06:59'), 0);
    expect(h).toMatchObject({ boleh: false, alasan: 'belum-jam-main' });
  });

  it('lewat jam main mulai 20.00', () => {
    const h = bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-02', '20:00'), 0);
    expect(h).toMatchObject({ boleh: false, alasan: 'lewat-jam-main' });
  });

  it('sisa menit tidak melewati jam tutup', () => {
    const h = bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-02', '19:30'), 0);
    expect(h).toMatchObject({ boleh: true, sisaMenit: 30 });
  });

  it('waktu habis setelah 120 menit', () => {
    const h = bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-02'), 120);
    expect(h).toMatchObject({ boleh: false, alasan: 'waktu-habis', sisaMenit: 0 });
  });

  it('bonus waktu dari orang tua menambah kuota', () => {
    const h = bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-02'), 120, 30);
    expect(h).toMatchObject({ boleh: true, sisaMenit: 30 });
  });

  it('hari sekolah tetap tutup', () => {
    const h = bolehMain(ATURAN_BAWAAN, kalender, wib('2027-01-04'), 0);
    expect(h).toEqual({ boleh: false, tanggal: '2027-01-04', alasan: 'hari-sekolah', sisaMenit: 0 });
  });

  it('memakai zona waktu keluarga, bukan UTC', () => {
    // Sabtu 2 Jan pukul 23.30 UTC = Minggu 3 Jan 06.30 WIB (belum jam main)
    const h = bolehMain(ATURAN_BAWAAN, kalender, new Date('2027-01-02T23:30:00Z'), 0);
    expect(h).toMatchObject({ tanggal: '2027-01-03', alasan: 'belum-jam-main' });
    // Zona WITA: 07.30 sudah jam main
    const wita = bolehMain(aturan({ zonaWaktu: 'Asia/Makassar' }), kalender, new Date('2027-01-02T23:30:00Z'), 0);
    expect(wita).toMatchObject({ tanggal: '2027-01-03', boleh: true });
  });
});

describe('hariMainBerikutnya', () => {
  it('dari Senin menuju Sabtu', () => {
    expect(hariMainBerikutnya(ATURAN_BAWAAN, kalender, wib('2027-01-04'))).toEqual({
      tanggal: '2027-01-05',
      sumber: 'tanggal-merah',
      nama: 'Isra Mikraj Nabi Muhammad SAW 1448 H',
    });
    expect(hariMainBerikutnya(ATURAN_BAWAAN, kalender, wib('2027-01-06'))).toEqual({
      tanggal: '2027-01-09',
      sumber: 'hari-mingguan',
    });
  });

  it('hari ini jika masih pagi di hari main', () => {
    expect(hariMainBerikutnya(ATURAN_BAWAAN, kalender, wib('2027-01-02', '06:00'))?.tanggal).toBe('2027-01-02');
  });

  it('null jika semua hari ditutup', () => {
    const a = aturan({ hariMainMingguan: [], ikutTanggalMerah: false, ikutCutiBersama: false, ikutLiburSekolah: false });
    expect(hariMainBerikutnya(a, kalender, wib('2027-01-04'), 30)).toBeNull();
  });
});

describe('periksaAturan', () => {
  it('aturan bawaan valid', () => expect(periksaAturan(ATURAN_BAWAAN)).toEqual([]));
  it('menolak nilai yang salah', () => {
    const salah = periksaAturan(
      aturan({
        zonaWaktu: 'Mars/Olympus',
        hariMainMingguan: [7],
        menitMulai: 600,
        menitSelesai: 500,
        batasMenitHarian: 9999,
        tanggalDibuka: ['2027-02-30'],
      }),
    );
    expect(salah).toHaveLength(5);
  });
});
