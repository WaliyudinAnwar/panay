// Token dasbor: bukti bahwa orang tua baru saja memasukkan PIN yang benar. Berlaku 15 menit.
// Format: base64url(payload JSON) + "." + base64url(HMAC-SHA256).

export const UMUR_TOKEN_MS = 15 * 60 * 1000;

export interface IsiToken {
  /** id keluarga */
  fid: string;
  /** id pengguna (orang tua) */
  uid: string;
  /** kedaluwarsa, epoch ms */
  exp: number;
}

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dariB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

async function kunci(rahasia: string): Promise<CryptoKey> {
  if (rahasia.length < 32) throw new Error('rahasia token minimal 32 karakter');
  return crypto.subtle.importKey('raw', new TextEncoder().encode(rahasia), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

export async function buatToken(fid: string, uid: string, rahasia: string, sekarang = Date.now()): Promise<string> {
  const isi: IsiToken = { fid, uid, exp: sekarang + UMUR_TOKEN_MS };
  const badan = b64url(new TextEncoder().encode(JSON.stringify(isi)));
  const tanda = new Uint8Array(await crypto.subtle.sign('HMAC', await kunci(rahasia), new TextEncoder().encode(badan)));
  return `${badan}.${b64url(tanda)}`;
}

/** Kembalikan isi token jika tanda tangan sah dan belum kedaluwarsa; selain itu null. */
export async function bacaToken(token: string, rahasia: string, sekarang = Date.now()): Promise<IsiToken | null> {
  const [badan, tanda, lebih] = token.split('.');
  if (!badan || !tanda || lebih !== undefined) return null;
  try {
    const sah = await crypto.subtle.verify(
      'HMAC',
      await kunci(rahasia),
      dariB64url(tanda) as BufferSource,
      new TextEncoder().encode(badan),
    );
    if (!sah) return null;
    const isi = JSON.parse(new TextDecoder().decode(dariB64url(badan))) as IsiToken;
    if (typeof isi.exp !== 'number' || sekarang >= isi.exp) return null;
    return isi;
  } catch {
    return null;
  }
}
