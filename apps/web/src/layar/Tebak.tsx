import { type PaketTebak, buatAcak, buatSesi, hitungBintang } from '@panay/game-tebak';
import { useEffect, useMemo, useState } from 'react';
import { bicara, diam } from '../narator';
import { bacaSuara, simpanBintang, simpanSuara } from '../penyimpanan';

const WARNA_PILIHAN = ['#6fb8ff', '#ffc93c', '#ff8fb1'];
const PUJIAN = ['Hebat!', 'Pintar!', 'Keren!', 'Betul sekali!'];

interface Props {
  paket: PaketTebak;
  kembali: () => void;
}

export function Tebak({ paket, kembali }: Props) {
  const [benih, setBenih] = useState(() => Date.now());
  const sesi = useMemo(() => buatSesi(paket, buatAcak(benih)), [paket, benih]);
  const [nomor, setNomor] = useState(0);
  const [salah, setSalah] = useState<string[]>([]);
  const [benar, setBenar] = useState(false);
  const [totalSalah, setTotalSalah] = useState(0);
  const [selesai, setSelesai] = useState(false);
  const [suara, setSuara] = useState(bacaSuara);

  const soal = sesi[nomor]!;
  const pujian = PUJIAN[nomor % PUJIAN.length]!;

  useEffect(() => {
    if (!selesai) bicara(paket.pertanyaan);
  }, [nomor, selesai, paket.pertanyaan]);
  useEffect(() => diam, []);

  function pilih(jawaban: string) {
    if (benar || salah.includes(jawaban)) return;
    if (jawaban === soal.kartu.jawaban) {
      setBenar(true);
      bicara(`${pujian} Ini ${soal.kartu.jawaban}. ${soal.kartu.fakta}`);
    } else {
      setSalah([...salah, jawaban]);
      setTotalSalah(totalSalah + 1);
      bicara('Hampir! Coba lagi, yuk.');
    }
  }

  function lanjut() {
    if (nomor + 1 < sesi.length) {
      setNomor(nomor + 1);
      setSalah([]);
      setBenar(false);
    } else {
      const bintang = hitungBintang(totalSalah);
      simpanBintang(paket.id, bintang);
      setSelesai(true);
      bicara(bintang === 3 ? 'Luar biasa! Tiga bintang!' : `Hore! Kamu dapat ${bintang} bintang!`);
    }
  }

  function mainLagi() {
    setBenih(Date.now());
    setNomor(0);
    setSalah([]);
    setBenar(false);
    setTotalSalah(0);
    setSelesai(false);
  }

  function gantiSuara() {
    simpanSuara(!suara);
    setSuara(!suara);
    if (suara) diam();
  }

  const atas = (
    <div className="bar-atas">
      <button className="tombol-kecil" type="button" onClick={kembali} aria-label="Kembali">
        ←
      </button>
      <div className="titik-progres" aria-label={`Soal ${nomor + 1} dari ${sesi.length}`}>
        {sesi.map((s, i) => (
          <span key={s.kartu.id} className={i < nomor || (i === nomor && (benar || selesai)) ? 'titik isi' : 'titik'} />
        ))}
      </div>
      <button className="tombol-kecil" type="button" onClick={gantiSuara} aria-label={suara ? 'Matikan suara' : 'Nyalakan suara'}>
        {suara ? '🔊' : '🔇'}
      </button>
    </div>
  );

  if (selesai) {
    const bintang = hitungBintang(totalSalah);
    return (
      <main className="layar tebak">
        {atas}
        <h1>Hore, selesai!</h1>
        <p className="bintang-besar" aria-label={`${bintang} dari 3 bintang`}>
          {'★'.repeat(bintang)}
          <span className="redup">{'★'.repeat(3 - bintang)}</span>
        </p>
        <div className="tombol-baris">
          <button className="tombol hijau" type="button" onClick={mainLagi}>
            Main lagi
          </button>
          <button className="tombol putih" type="button" onClick={kembali}>
            Kembali
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="layar tebak">
      {atas}
      <div className="tebak-isi">
        <div className="kartu-soal">
          {benar && <span className="lencana-hebat">{pujian.toUpperCase()}</span>}
          <span className="gambar-soal" role="img" aria-label="gambar yang harus ditebak">
            {soal.kartu.gambar}
          </span>
          {benar && <p className="fakta">{soal.kartu.fakta}</p>}
        </div>
        <div className="kolom-jawab">
          <button className="pertanyaan" type="button" onClick={() => bicara(paket.pertanyaan)}>
            {paket.pertanyaan} <span aria-hidden="true">🔈</span>
          </button>
          {soal.pilihan.map((p, i) => {
            const kelas = benar && p === soal.kartu.jawaban ? 'pilihan betul' : salah.includes(p) ? 'pilihan keliru' : 'pilihan';
            return (
              <button
                key={p}
                className={kelas}
                style={{ background: kelas === 'pilihan' ? WARNA_PILIHAN[i] : undefined }}
                type="button"
                onClick={() => pilih(p)}
                disabled={benar && p !== soal.kartu.jawaban}
              >
                {p}
                {kelas === 'pilihan betul' && <span aria-hidden="true"> ✓</span>}
              </button>
            );
          })}
          <p className="pesan" aria-live="polite">
            {salah.length > 0 && !benar ? 'Hampir! Coba lagi, yuk.' : ''}
          </p>
          {benar && (
            <button className="tombol hijau" type="button" onClick={lanjut}>
              Lanjut
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
