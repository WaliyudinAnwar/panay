import { type HasilJadwal, bagianWaktu, bolehMain, hariMainBerikutnya } from '@panay/core';
import { useEffect, useState } from 'react';
import { kalender } from './kalender';
import { bacaAturan, bacaMenit, tambahMenit } from './penyimpanan';

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function sebutTanggal(t: string): string {
  const [th, bl, tg] = t.split('-').map(Number);
  const hari = new Date(Date.UTC(th!, bl! - 1, tg!)).getUTCDay();
  return `${NAMA_HARI[hari]}, ${tg} ${NAMA_BULAN[bl! - 1]}`;
}

function hitung(): HasilJadwal {
  const aturan = bacaAturan();
  const sekarang = new Date();
  const { tanggal } = bagianWaktu(sekarang, aturan.zonaWaktu);
  return bolehMain(aturan, kalender, sekarang, bacaMenit(tanggal));
}

export function App() {
  const [hasil, setHasil] = useState(hitung);

  // Hitung ulang tiap menit; selama boleh main, catat menit terpakai.
  useEffect(() => {
    const id = setInterval(() => {
      const kini = hitung();
      if (kini.boleh && document.visibilityState === 'visible') tambahMenit(kini.tanggal, 1);
      setHasil(hitung());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  if (hasil.boleh) {
    return (
      <main className="layar buka">
        <h1>Panay buka!</h1>
        <p className="sub">
          {hasil.namaLibur ? `Hari ini libur: ${hasil.namaLibur}. ` : ''}Waktu main tersisa {hasil.sisaMenit} menit.
        </p>
        <div className="tombol-baris">
          <button className="tombol hijau" type="button">Tebak Gambar</button>
          <button className="tombol biru" type="button">Petualangan Nusantara</button>
        </div>
        <p className="catatan">Gamenya sedang dibangun. Sampai jumpa di tahap berikutnya!</p>
      </main>
    );
  }

  const berikut = hariMainBerikutnya(bacaAturan(), kalender, new Date());
  const pesan: Record<string, string> = {
    'hari-sekolah': 'Hari ini hari sekolah. Semangat belajar ya!',
    'ditutup-ortu': 'Hari ini Panay libur dulu, kata Ayah atau Ibu.',
    'belum-jam-main': 'Masih terlalu pagi. Panay belum bangun.',
    'lewat-jam-main': 'Sudah malam. Panay tidur dulu, kamu juga ya!',
    'waktu-habis': 'Waktu main hari ini sudah habis. Hebat sudah main!',
  };
  return (
    <main className="layar tidur">
      <h1>Panay sedang tidur</h1>
      <p className="sub">{pesan[hasil.alasan ?? 'hari-sekolah']}</p>
      {berikut && (
        <p className="kapan">
          Main lagi: <strong>{sebutTanggal(berikut.tanggal)}</strong>
          {berikut.nama ? ` (${berikut.nama})` : ''}
        </p>
      )}
    </main>
  );
}
