// Cek PIN dasbor dan terbitkan token 15 menit; juga untuk membuat atau mengganti PIN.
// Body: { aksi: 'cek', familyId, pin } | { aksi: 'atur', familyId, pinBaru, token? }
import { GalatHttp, json, layani } from '../_shared/http.ts';
import { buatCatatanPin, cobaPin, pinValid } from '../_shared/pin.ts';
import { dariKolom, keKolom } from '../_shared/simpan-pin.ts';
import { klienAdmin, pastikanAnggota, penggunaDari, rahasiaToken } from '../_shared/supabase.ts';
import { UMUR_TOKEN_MS, bacaToken, buatToken } from '../_shared/token.ts';

Deno.serve(
  layani(async (req) => {
    if (req.method !== 'POST') throw new GalatHttp(405, 'pakai POST');
    const admin = klienAdmin();
    const uid = await penggunaDari(req, admin);
    const body = await req.json().catch(() => ({}));
    const familyId = body.familyId;
    if (typeof familyId !== 'string') throw new GalatHttp(400, 'familyId wajib');
    await pastikanAnggota(admin, familyId, uid);

    const { data: baris, error } = await admin.from('family_pins').select('*').eq('family_id', familyId).maybeSingle();
    if (error) throw error;
    const catatan = baris ? dariKolom(baris) : null;

    if (body.aksi === 'cek') {
      if (!catatan) throw new GalatHttp(404, 'PIN belum dibuat');
      const hasil = await cobaPin(catatan, String(body.pin ?? ''), Date.now());
      const { error: e2 } = await admin.from('family_pins').update(keKolom(hasil.catatan)).eq('family_id', familyId);
      if (e2) throw e2;
      if (!hasil.ok) return json({ ok: false, sisaCoba: hasil.sisaCoba, terkunciSampai: hasil.terkunciSampai ?? null }, 403);
      const token = await buatToken(familyId, uid, rahasiaToken());
      return json({ ok: true, token, berlakuSampai: Date.now() + UMUR_TOKEN_MS });
    }

    if (body.aksi === 'atur') {
      // Mengganti PIN yang sudah ada butuh token dari PIN lama.
      if (catatan) {
        const isi = await bacaToken(String(body.token ?? ''), rahasiaToken());
        if (!isi || isi.fid !== familyId || isi.uid !== uid) throw new GalatHttp(403, 'masukkan PIN lama dulu');
      }
      if (typeof body.pinBaru !== 'string' || !pinValid(body.pinBaru)) throw new GalatHttp(400, 'PIN harus 4 angka');
      const baru = await buatCatatanPin(body.pinBaru);
      const { error: e3 } = await admin.from('family_pins').upsert({ family_id: familyId, ...keKolom(baru) });
      if (e3) throw e3;
      return json({ ok: true });
    }

    throw new GalatHttp(400, 'aksi tidak dikenal');
  }),
);
