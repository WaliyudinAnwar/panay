import { type HasilJadwal, bagianWaktu, bolehMain } from '@panay/core';
import type { PaketTebak } from '@panay/game-tebak';
import { useCallback, useEffect, useState } from 'react';
import { kalenderUntuk } from './kalender';
import { Beranda } from './layar/Beranda';
import { Dasbor } from './layar/Dasbor';
import { Gerbang } from './layar/Gerbang';
import { Tebak } from './layar/Tebak';
import { bacaAturan, bacaBonus, bacaMenit, bacaProvinsi, tambahMenit } from './penyimpanan';

export const SESI_DASBOR_MS = 15 * 60 * 1000;

type Layar = { nama: 'beranda' } | { nama: 'tebak'; paket: PaketTebak } | { nama: 'gerbang' } | { nama: 'dasbor'; sampai: number };

export function hitungJadwal(sekarang = new Date()): HasilJadwal {
  const aturan = bacaAturan();
  const { tanggal } = bagianWaktu(sekarang, aturan.zonaWaktu);
  return bolehMain(aturan, kalenderUntuk(bacaProvinsi()), sekarang, bacaMenit(tanggal), bacaBonus(tanggal));
}

export function App() {
  const [layar, setLayar] = useState<Layar>({ nama: 'beranda' });
  const [jadwal, setJadwal] = useState(() => hitungJadwal());
  const segarkan = useCallback(() => setJadwal(hitungJadwal()), []);

  // Tiap menit: catat menit main (hanya saat anak sedang di area main dan layar terlihat), lalu hitung ulang.
  useEffect(() => {
    const id = setInterval(() => {
      const kini = hitungJadwal();
      const diAreaAnak = layar.nama === 'beranda' || layar.nama === 'tebak';
      if (kini.boleh && diAreaAnak && document.visibilityState === 'visible') tambahMenit(kini.tanggal, 1);
      setJadwal(hitungJadwal());
      if (layar.nama === 'dasbor' && Date.now() > layar.sampai) setLayar({ nama: 'beranda' });
    }, 60_000);
    return () => clearInterval(id);
  }, [layar]);

  // Waktu habis atau jam tutup di tengah game: kembali ke beranda (yang menampilkan layar tidur).
  useEffect(() => {
    if (!jadwal.boleh && layar.nama === 'tebak') setLayar({ nama: 'beranda' });
  }, [jadwal.boleh, layar.nama]);

  const keBeranda = () => {
    segarkan();
    setLayar({ nama: 'beranda' });
  };

  switch (layar.nama) {
    case 'tebak':
      return <Tebak paket={layar.paket} kembali={keBeranda} />;
    case 'gerbang':
      return (
        <Gerbang
          kembali={keBeranda}
          masuk={() => setLayar({ nama: 'dasbor', sampai: Date.now() + SESI_DASBOR_MS })}
        />
      );
    case 'dasbor':
      return <Dasbor keluar={keBeranda} />;
    default:
      return (
        <Beranda
          jadwal={jadwal}
          mainTebak={(paket) => setLayar({ nama: 'tebak', paket })}
          keOrangTua={() => setLayar({ nama: 'gerbang' })}
        />
      );
  }
}
