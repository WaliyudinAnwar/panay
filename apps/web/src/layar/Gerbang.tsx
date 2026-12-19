import { PIN_PANJANG, buatCatatanPin, cobaPin, pinTerkunci } from '@panay/core';
import { useMemo, useState } from 'react';
import { kocok, buatAcak } from '@panay/game-tebak';
import { bacaCatatanPin, simpanCatatanPin } from '../penyimpanan';

type Tahap = 'soal' | 'pin' | 'buat' | 'ulang';

function buatSoal() {
  const acak = buatAcak(Date.now());
  const a = 12 + Math.floor(acak() * 17); // 12–28
  const b = 3 + Math.floor(acak() * 6); // 3–8
  const jawaban = a * b;
  const pilihan = kocok([jawaban, jawaban + b, jawaban - b, jawaban + 10], acak);
  return { teks: `${a} × ${b} = ?`, jawaban, pilihan };
}

interface Props {
  kembali: () => void;
  masuk: () => void;
}

export function Gerbang({ kembali, masuk }: Props) {
  const soal = useMemo(buatSoal, []);
  const [tahap, setTahap] = useState<Tahap>('soal');
  const [pin, setPin] = useState('');
  const [pinPertama, setPinPertama] = useState('');
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);

  function jawabSoal(n: number) {
    if (n !== soal.jawaban) return setPesan('Jawaban belum tepat. Coba lagi.');
    setPesan('');
    setTahap(bacaCatatanPin() ? 'pin' : 'buat');
  }

  async function pinLengkap(isi: string) {
    setSibuk(true);
    try {
      if (tahap === 'buat') {
        setPinPertama(isi);
        setTahap('ulang');
        setPesan('');
      } else if (tahap === 'ulang') {
        if (isi !== pinPertama) {
          setTahap('buat');
          setPesan('PIN tidak sama. Ulangi dari awal.');
        } else {
          simpanCatatanPin(await buatCatatanPin(isi));
          masuk();
        }
      } else {
        const catatan = bacaCatatanPin();
        if (!catatan) return setTahap('buat');
        const hasil = await cobaPin(catatan, isi, Date.now());
        simpanCatatanPin(hasil.catatan);
        if (hasil.ok) return masuk();
        setPesan(
          hasil.terkunciSampai
            ? `Terlalu banyak salah. Coba lagi pukul ${new Date(hasil.terkunciSampai).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}.`
            : `PIN salah. Sisa ${hasil.sisaCoba} kali coba.`,
        );
      }
    } finally {
      setPin('');
      setSibuk(false);
    }
  }

  function tekan(tombol: string) {
    if (sibuk) return;
    if (tombol === 'Hapus') return setPin(pin.slice(0, -1));
    const baru = (pin + tombol).slice(0, PIN_PANJANG);
    setPin(baru);
    if (baru.length === PIN_PANJANG) void pinLengkap(baru);
  }

  const catatan = bacaCatatanPin();
  const terkunci = tahap === 'pin' && catatan !== null && pinTerkunci(catatan, Date.now());
  const judulPin = { pin: 'Masukkan PIN', buat: `Buat PIN baru (${PIN_PANJANG} angka)`, ulang: 'Ulangi PIN', soal: '' }[tahap];

  return (
    <main className="ortu gerbang">
      <button className="ortu-kembali" type="button" onClick={kembali}>
        ← Kembali
      </button>
      <section className="ortu-kartu">
        <h1>Khusus orang tua</h1>
        <p className="ortu-teks">
          Area ini untuk mengatur jadwal main dan durasi. Jawab pertanyaan lalu masukkan PIN untuk masuk.
        </p>
        {tahap === 'soal' ? (
          <>
            <h2>Pertanyaan untuk orang dewasa</h2>
            <p className="soal-ortu">{soal.teks}</p>
            <div className="pilihan-ortu">
              {soal.pilihan.map((n) => (
                <button key={n} type="button" onClick={() => jawabSoal(n)}>
                  {n}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2>{judulPin}</h2>
            <div className="titik-pin" aria-label={`${pin.length} dari ${PIN_PANJANG} angka`}>
              {Array.from({ length: PIN_PANJANG }, (_, i) => (
                <span key={i} className={i < pin.length ? 'isi' : ''} />
              ))}
            </div>
            <div className="papan-pin">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Hapus'].map((t, i) =>
                t === '' ? (
                  <span key={i} />
                ) : (
                  <button key={t} type="button" onClick={() => tekan(t)} disabled={terkunci || sibuk}>
                    {t}
                  </button>
                ),
              )}
            </div>
            {tahap === 'pin' && <p className="ortu-catatan">Lupa PIN? Untuk sementara, hapus data situs Panay di pengaturan browser. Reset lewat email menyusul setelah akun orang tua aktif.</p>}
          </>
        )}
        <p className="ortu-pesan" aria-live="polite">
          {pesan}
        </p>
      </section>
    </main>
  );
}
