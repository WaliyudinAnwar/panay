import { bacaSuara } from './penyimpanan';

// Narator memakai suara sintetis bawaan perangkat (Web Speech API): gratis dan jalan tanpa internet
// di kebanyakan HP. Nada sedikit dinaikkan supaya terdengar ceria.
let suaraIndonesia: SpeechSynthesisVoice | null | undefined;

function pilihSuara(): SpeechSynthesisVoice | null {
  if (suaraIndonesia !== undefined) return suaraIndonesia;
  const semua = typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices();
  if (semua.length === 0) return null; // daftar suara belum dimuat; coba lagi nanti
  suaraIndonesia = semua.find((s) => s.lang === 'id-ID') ?? semua.find((s) => s.lang.startsWith('id')) ?? null;
  return suaraIndonesia;
}

export function bicara(teks: string): void {
  if (!bacaSuara() || typeof speechSynthesis === 'undefined') return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(teks);
  u.lang = 'id-ID';
  const suara = pilihSuara();
  if (suara) u.voice = suara;
  u.pitch = 1.25;
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

export function diam(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}
