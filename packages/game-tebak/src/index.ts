/** Satu kartu gambar. Gambar sementara memakai emoji; paket bergambar ilustrasi menyusul. */
export interface KartuTebak {
  id: string;
  gambar: string;
  jawaban: string;
  /** Fakta singkat yang dibacakan narator setelah jawaban benar. */
  fakta: string;
}

export interface PaketTebak {
  id: string;
  nama: string;
  /** Pertanyaan yang ditampilkan dan dibacakan, misalnya "Ini hewan apa?" */
  pertanyaan: string;
  kartu: KartuTebak[];
}

export interface Soal {
  kartu: KartuTebak;
  /** Tiga pilihan jawaban, salah satunya benar, urutan acak. */
  pilihan: string[];
}

export const JUMLAH_PILIHAN = 3;
export const SOAL_PER_SESI = 5;

/** Pengacak dengan benih (mulberry32), supaya tes bisa diulang. */
export function buatAcak(benih: number): () => number {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function kocok<T>(isi: readonly T[], acak: () => number): T[] {
  const hasil = [...isi];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j]!, hasil[i]!];
  }
  return hasil;
}

/** Buat satu sesi: kartu berbeda-beda, pengecoh diambil dari paket yang sama. */
export function buatSesi(paket: PaketTebak, acak: () => number, jumlahSoal = SOAL_PER_SESI): Soal[] {
  if (paket.kartu.length < JUMLAH_PILIHAN) throw new Error(`paket ${paket.id} butuh minimal ${JUMLAH_PILIHAN} kartu`);
  const terpilih = kocok(paket.kartu, acak).slice(0, Math.min(jumlahSoal, paket.kartu.length));
  return terpilih.map((kartu) => {
    const pengecoh = kocok(
      paket.kartu.filter((k) => k.jawaban !== kartu.jawaban),
      acak,
    )
      .slice(0, JUMLAH_PILIHAN - 1)
      .map((k) => k.jawaban);
    return { kartu, pilihan: kocok([kartu.jawaban, ...pengecoh], acak) };
  });
}

/**
 * Bintang akhir sesi dari jumlah tebakan salah. Tidak pernah nol: anak selalu dapat minimal satu bintang.
 * 0–1 salah: 3 bintang, 2–3 salah: 2 bintang, lebih: 1 bintang.
 */
export function hitungBintang(totalSalah: number): 1 | 2 | 3 {
  if (totalSalah <= 1) return 3;
  if (totalSalah <= 3) return 2;
  return 1;
}

/** Periksa paket konten: id unik, jawaban unik, isian tidak kosong. Mengembalikan daftar kesalahan. */
export function periksaPaket(p: PaketTebak): string[] {
  const salah: string[] = [];
  const id = new Set<string>();
  const jawaban = new Set<string>();
  if (p.kartu.length < JUMLAH_PILIHAN) salah.push(`${p.id}: kurang dari ${JUMLAH_PILIHAN} kartu`);
  for (const k of p.kartu) {
    if (id.has(k.id)) salah.push(`${p.id}: id ganda ${k.id}`);
    if (jawaban.has(k.jawaban)) salah.push(`${p.id}: jawaban ganda ${k.jawaban}`);
    if (!k.gambar || !k.jawaban || !k.fakta) salah.push(`${p.id}: kartu ${k.id} belum lengkap`);
    if (k.jawaban.length > 16) salah.push(`${p.id}: jawaban ${k.jawaban} terlalu panjang untuk tombol`);
    id.add(k.id);
    jawaban.add(k.jawaban);
  }
  return salah;
}
