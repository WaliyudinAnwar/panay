import { type HasilJadwal, hariMainBerikutnya } from '@panay/core';
import type { PaketTebak } from '@panay/game-tebak';
import { kalenderUntuk } from '../kalender';
import { PAKET_TEBAK } from '../paket';
import { bacaAturan, bacaBintang, bacaProvinsi } from '../penyimpanan';
import { sebutTanggal } from '../tanggal';

const PESAN_TUTUP: Record<string, string> = {
  'hari-sekolah': 'Hari ini hari sekolah. Semangat belajar ya!',
  'ditutup-ortu': 'Hari ini Panay libur dulu, kata Ayah atau Ibu.',
  'belum-jam-main': 'Masih terlalu pagi. Panay belum bangun.',
  'lewat-jam-main': 'Sudah malam. Panay tidur dulu, kamu juga ya!',
  'waktu-habis': 'Waktu main hari ini sudah habis. Hebat sudah main!',
};

interface Props {
  jadwal: HasilJadwal;
  mainTebak: (p: PaketTebak) => void;
  keOrangTua: () => void;
}

export function Beranda({ jadwal, mainTebak, keOrangTua }: Props) {
  const tombolOrtu = (
    <button className="tombol-ortu" type="button" onClick={keOrangTua}>
      Orang tua
    </button>
  );

  if (!jadwal.boleh) {
    const berikut = hariMainBerikutnya(bacaAturan(), kalenderUntuk(bacaProvinsi()), new Date());
    return (
      <main className="layar tidur">
        {tombolOrtu}
        <div className="bulan" aria-hidden="true" />
        <h1>Panay sedang tidur</h1>
        <p className="sub">{PESAN_TUTUP[jadwal.alasan ?? 'hari-sekolah']}</p>
        {berikut && (
          <p className="kapan">
            Main lagi: <strong>{sebutTanggal(berikut.tanggal)}</strong>
            {berikut.nama ? ` (${berikut.nama})` : ''}
          </p>
        )}
      </main>
    );
  }

  return (
    <main className="layar buka">
      {tombolOrtu}
      <header className="hud">
        <h1>Panay buka!</h1>
        <p className="sisa" aria-live="polite">
          ⏱ {jadwal.sisaMenit} menit lagi
        </p>
      </header>
      {jadwal.namaLibur && <p className="sub">Hari ini libur: {jadwal.namaLibur}</p>}
      <h2 className="judul-bagian">Tebak Gambar</h2>
      <div className="kartu-baris">
        {PAKET_TEBAK.map(({ paket, warna }) => {
          const bintang = bacaBintang(paket.id);
          return (
            <button
              key={paket.id}
              className="kartu-paket"
              style={{ background: warna }}
              type="button"
              onClick={() => mainTebak(paket)}
            >
              <span className="kartu-gambar" aria-hidden="true">
                {paket.kartu[0]?.gambar}
              </span>
              <span className="kartu-nama">{paket.nama}</span>
              <span className="kartu-bintang" aria-label={`${bintang} dari 3 bintang`}>
                {'★'.repeat(bintang)}
                <span className="redup">{'★'.repeat(3 - bintang)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <button className="tombol abu" type="button" disabled>
        Petualangan Nusantara (segera)
      </button>
    </main>
  );
}
