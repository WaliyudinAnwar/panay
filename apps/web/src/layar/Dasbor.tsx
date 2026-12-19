import { ATURAN_BAWAAN, type AturanJadwal, bagianWaktu, bolehMain, periksaAturan, tanggalValid } from '@panay/core';
import { useState } from 'react';
import { PROVINSI_TERSEDIA, kalenderUntuk } from '../kalender';
import {
  bacaAturan,
  bacaBonus,
  bacaMenit,
  bacaProvinsi,
  simpanAturan,
  simpanProvinsi,
  tambahBonus,
} from '../penyimpanan';
import { DAFTAR_PROVINSI } from '../provinsi';
import { jam, sebutTanggal } from '../tanggal';

// Urutan tampilan Senin..Minggu, nilai 0 = Minggu.
const HARI = [
  { nilai: 1, label: 'Sen' },
  { nilai: 2, label: 'Sel' },
  { nilai: 3, label: 'Rab' },
  { nilai: 4, label: 'Kam' },
  { nilai: 5, label: 'Jum' },
  { nilai: 6, label: 'Sab' },
  { nilai: 0, label: 'Min' },
];
const PILIHAN_MULAI = [6, 7, 8, 9, 10].map((j) => j * 60);
const PILIHAN_SELESAI = [17, 18, 19, 20, 21].map((j) => j * 60);

const ALASAN: Record<string, string> = {
  'hari-sekolah': 'tutup, hari sekolah',
  'ditutup-ortu': 'tutup, ditutup orang tua',
  'belum-jam-main': 'belum jam main',
  'lewat-jam-main': 'sudah lewat jam main',
  'waktu-habis': 'waktu main hari ini sudah habis',
};
const SUMBER: Record<string, string> = {
  'dibuka-ortu': 'dibuka orang tua',
  'tanggal-merah': 'tanggal merah',
  'cuti-bersama': 'cuti bersama',
  'libur-sekolah': 'libur sekolah',
  'hari-mingguan': 'hari main mingguan',
};

function Saklar({ nyala, ubah, label }: { nyala: boolean; ubah: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={nyala} aria-label={label} className="saklar" onClick={() => ubah(!nyala)}>
      <span />
    </button>
  );
}

export function Dasbor({ keluar }: { keluar: () => void }) {
  const [aturan, setAturan] = useState<AturanJadwal>(bacaAturan);
  const [provinsi, setProvinsi] = useState<string | null>(bacaProvinsi);
  const [kesalahan, setKesalahan] = useState<string[]>([]);
  const [tanggalBaru, setTanggalBaru] = useState('');
  const [, setVersi] = useState(0);

  const sekarang = new Date();
  const hariIni = bagianWaktu(sekarang, aturan.zonaWaktu).tanggal;
  const status = bolehMain(aturan, kalenderUntuk(provinsi), sekarang, bacaMenit(hariIni), bacaBonus(hariIni));

  function ubah(sebagian: Partial<AturanJadwal>) {
    const baru = { ...aturan, ...sebagian };
    const salah = periksaAturan(baru);
    setKesalahan(salah);
    if (salah.length === 0) {
      setAturan(baru);
      simpanAturan(baru);
    }
  }

  function ubahProvinsi(p: string) {
    const nilai = p || null;
    setProvinsi(nilai);
    simpanProvinsi(nilai);
  }

  function tambahTanggal(jenis: 'tanggalDibuka' | 'tanggalDitutup') {
    if (!tanggalValid(tanggalBaru)) return setKesalahan(['Pilih tanggal dulu.']);
    const lain = jenis === 'tanggalDibuka' ? 'tanggalDitutup' : 'tanggalDibuka';
    ubah({
      [jenis]: [...new Set([...aturan[jenis], tanggalBaru])].sort(),
      [lain]: aturan[lain].filter((t) => t !== tanggalBaru),
    });
    setTanggalBaru('');
  }

  const adaDataSekolah = provinsi !== null && PROVINSI_TERSEDIA.includes(provinsi);
  const tanggalKhusus = [
    ...aturan.tanggalDibuka.map((t) => ({ t, jenis: 'tanggalDibuka' as const })),
    ...aturan.tanggalDitutup.map((t) => ({ t, jenis: 'tanggalDitutup' as const })),
  ]
    .filter(({ t }) => t >= hariIni)
    .sort((a, b) => a.t.localeCompare(b.t));

  return (
    <main className="ortu dasbor">
      <aside className="dasbor-menu">
        <strong className="dasbor-logo">Panay</strong>
        <span className="aktif">Jadwal main</span>
        <span className="nanti">Ringkasan main (segera)</span>
        <span className="nanti">Profil anak (segera)</span>
        <button type="button" onClick={keluar}>
          Keluar dari dasbor
        </button>
      </aside>

      <div className="dasbor-isi">
        <header className="dasbor-kepala">
          <h1>Jadwal main</h1>
          <button type="button" className="tautan" onClick={() => ubah({ ...ATURAN_BAWAAN })}>
            Kembalikan ke default
          </button>
        </header>

        <p className={status.boleh ? 'status buka' : 'status tutup'}>
          Hari ini ({sebutTanggal(hariIni)}):{' '}
          {status.boleh
            ? `buka (${status.namaLibur ?? SUMBER[status.sumber ?? '']}), sisa ${status.sisaMenit} menit`
            : ALASAN[status.alasan ?? '']}
        </p>

        {kesalahan.length > 0 && (
          <p className="ortu-pesan" role="alert">
            {kesalahan.join(', ')}
          </p>
        )}

        <section className="panel">
          <h2>Hari main setiap minggu</h2>
          <div className="hari-baris">
            {HARI.map(({ nilai, label }) => {
              const nyala = aturan.hariMainMingguan.includes(nilai);
              return (
                <button
                  key={nilai}
                  type="button"
                  aria-pressed={nyala}
                  className={nyala ? 'hari nyala' : 'hari'}
                  onClick={() =>
                    ubah({
                      hariMainMingguan: nyala
                        ? aturan.hariMainMingguan.filter((h) => h !== nilai)
                        : [...aturan.hariMainMingguan, nilai].sort(),
                    })
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <h2>Libur otomatis</h2>
          <div className="baris">
            <div>
              <strong>Tanggal merah dan cuti bersama</strong>
              <small>Mengikuti SKB 3 Menteri (data 2026 dan 2027)</small>
            </div>
            <Saklar
              label="Tanggal merah dan cuti bersama"
              nyala={aturan.ikutTanggalMerah && aturan.ikutCutiBersama}
              ubah={(v) => ubah({ ikutTanggalMerah: v, ikutCutiBersama: v })}
            />
          </div>
          <div className="baris">
            <div>
              <strong>Libur sekolah</strong>
              <small>Mengikuti kalender pendidikan provinsi</small>
            </div>
            <Saklar label="Libur sekolah" nyala={aturan.ikutLiburSekolah} ubah={(v) => ubah({ ikutLiburSekolah: v })} />
          </div>
          <label className="baris">
            <span>Provinsi</span>
            <select value={provinsi ?? ''} onChange={(e) => ubahProvinsi(e.target.value)}>
              <option value="">Belum dipilih</option>
              {DAFTAR_PROVINSI.map((p) => (
                <option key={p.kode} value={p.kode}>
                  {p.nama}
                </option>
              ))}
            </select>
          </label>
          {aturan.ikutLiburSekolah && provinsi && !adaDataSekolah && (
            <small className="peringatan">Kalender sekolah provinsi ini belum tersedia di Panay. Sementara pakai tanggal khusus di bawah.</small>
          )}
        </section>

        <section className="panel">
          <h2>Jam dan durasi</h2>
          <div className="baris">
            <label>
              Mulai{' '}
              <select value={aturan.menitMulai} onChange={(e) => ubah({ menitMulai: Number(e.target.value) })}>
                {PILIHAN_MULAI.map((m) => (
                  <option key={m} value={m}>
                    {jam(m)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Selesai{' '}
              <select value={aturan.menitSelesai} onChange={(e) => ubah({ menitSelesai: Number(e.target.value) })}>
                {PILIHAN_SELESAI.map((m) => (
                  <option key={m} value={m}>
                    {jam(m)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="baris">
            <span>Batas main per hari</span>
            <div className="penghitung">
              <button type="button" aria-label="Kurangi 15 menit" onClick={() => ubah({ batasMenitHarian: Math.max(0, aturan.batasMenitHarian - 15) })}>
                −
              </button>
              <output>{aturan.batasMenitHarian} menit</output>
              <button type="button" aria-label="Tambah 15 menit" onClick={() => ubah({ batasMenitHarian: Math.min(600, aturan.batasMenitHarian + 15) })}>
                +
              </button>
            </div>
          </div>
          <div className="baris">
            <span>
              Bonus hari ini{bacaBonus(hariIni) > 0 ? `: ${bacaBonus(hariIni)} menit` : ''}
            </span>
            <div className="penghitung">
              {[15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="lebar"
                  onClick={() => {
                    tambahBonus(hariIni, m);
                    setVersi((v) => v + 1);
                  }}
                >
                  +{m} menit
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Tanggal khusus</h2>
          <div className="baris">
            <input type="date" value={tanggalBaru} min={hariIni} onChange={(e) => setTanggalBaru(e.target.value)} aria-label="Tanggal" />
            <div className="penghitung">
              <button type="button" className="lebar" onClick={() => tambahTanggal('tanggalDibuka')}>
                Buka
              </button>
              <button type="button" className="lebar" onClick={() => tambahTanggal('tanggalDitutup')}>
                Tutup
              </button>
            </div>
          </div>
          {tanggalKhusus.length === 0 ? (
            <small>Belum ada. Contoh: buka saat anak sakit tidak sekolah, atau tutup saat ada ujian.</small>
          ) : (
            <ul className="daftar-tanggal">
              {tanggalKhusus.map(({ t, jenis }) => (
                <li key={t}>
                  <span>
                    {sebutTanggal(t, true)}: <strong>{jenis === 'tanggalDibuka' ? 'buka' : 'tutup'}</strong>
                  </span>
                  <button type="button" className="tautan" onClick={() => ubah({ [jenis]: aturan[jenis].filter((x) => x !== t) })}>
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
