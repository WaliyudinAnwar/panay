import type { CatatanPin } from './pin.ts';

// Kolom family_pins.pin_hash menyimpan "pbkdf2-sha256$<iterasi>$<garam>$<hash>".
export function keKolom(c: CatatanPin) {
  return {
    pin_hash: `pbkdf2-sha256$${c.iterasi}$${c.garam}$${c.hash}`,
    gagal: c.gagal,
    terkunci_sampai: c.terkunciSampai ? new Date(c.terkunciSampai).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

export function dariKolom(b: { pin_hash: string; gagal: number; terkunci_sampai: string | null }): CatatanPin {
  const [algo, iterasi, garam, hash] = b.pin_hash.split('$');
  if (algo !== 'pbkdf2-sha256' || !iterasi || !garam || !hash) throw new Error('format pin_hash tidak dikenal');
  return {
    hash,
    garam,
    iterasi: Number(iterasi),
    gagal: b.gagal,
    ...(b.terkunci_sampai ? { terkunciSampai: Date.parse(b.terkunci_sampai) } : {}),
  };
}
