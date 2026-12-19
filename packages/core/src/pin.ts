// Logika PIN dasbor orang tua. Hanya memakai WebCrypto, jadi sama persis di browser, Node, dan Deno.
// Berkas ini disalin apa adanya ke supabase/functions/_shared/pin.ts (CI memeriksa keduanya identik).

export const PIN_PANJANG = 4;
export const PIN_BATAS_GAGAL = 5;
export const PIN_KUNCI_MS = 15 * 60 * 1000;
export const PIN_ITERASI = 210_000;

export interface CatatanPin {
  /** PBKDF2-SHA256, base64 */
  hash: string;
  /** base64 */
  garam: string;
  iterasi: number;
  gagal: number;
  /** epoch ms; selama belum lewat, PIN tidak bisa dicoba */
  terkunciSampai?: number;
}

export interface HasilCobaPin {
  ok: boolean;
  catatan: CatatanPin;
  sisaCoba: number;
  terkunciSampai?: number;
}

export function pinValid(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_PANJANG}}$`).test(pin);
}

const keBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const dariBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function turunkan(pin: string, garam: Uint8Array, iterasi: number): Promise<Uint8Array> {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bit = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: garam as BufferSource, iterations: iterasi },
    kunci,
    256,
  );
  return new Uint8Array(bit);
}

export async function buatCatatanPin(pin: string, iterasi = PIN_ITERASI): Promise<CatatanPin> {
  if (!pinValid(pin)) throw new Error(`PIN harus ${PIN_PANJANG} angka`);
  const garam = crypto.getRandomValues(new Uint8Array(16));
  const hash = await turunkan(pin, garam, iterasi);
  return { hash: keBase64(hash), garam: keBase64(garam), iterasi, gagal: 0 };
}

export function pinTerkunci(c: CatatanPin, sekarang: number): boolean {
  return c.terkunciSampai !== undefined && sekarang < c.terkunciSampai;
}

/** Bandingkan tanpa berhenti di byte pertama yang beda. */
function samaPersis(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let beda = 0;
  for (let i = 0; i < a.length; i++) beda |= a[i]! ^ b[i]!;
  return beda === 0;
}

/** Coba PIN. Lima kali salah mengunci 15 menit. Mengembalikan catatan baru yang harus disimpan. */
export async function cobaPin(c: CatatanPin, pin: string, sekarang: number): Promise<HasilCobaPin> {
  if (pinTerkunci(c, sekarang)) return { ok: false, catatan: c, sisaCoba: 0, terkunciSampai: c.terkunciSampai };
  const cocok = pinValid(pin) && samaPersis(await turunkan(pin, dariBase64(c.garam), c.iterasi), dariBase64(c.hash));
  if (cocok) {
    const { terkunciSampai: _lama, ...sisa } = c;
    return { ok: true, catatan: { ...sisa, gagal: 0 }, sisaCoba: PIN_BATAS_GAGAL };
  }
  const gagal = (c.terkunciSampai !== undefined ? 0 : c.gagal) + 1;
  if (gagal >= PIN_BATAS_GAGAL) {
    const terkunciSampai = sekarang + PIN_KUNCI_MS;
    return { ok: false, catatan: { ...c, gagal: 0, terkunciSampai }, sisaCoba: 0, terkunciSampai };
  }
  const { terkunciSampai: _lama, ...sisa } = c;
  return { ok: false, catatan: { ...sisa, gagal }, sisaCoba: PIN_BATAS_GAGAL - gagal };
}
