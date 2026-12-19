// Semua perubahan dari dasbor orang tua. Wajib membawa token dari verify-pin.
// Body: { token, aksi: 'aturan' | 'bonus' | 'tambah-anak' | 'hapus-anak' | 'provinsi', ... }
import type { SupabaseClient } from '@supabase/supabase-js';
import { type AturanMasuk, keBaris, periksaAturanMasuk } from '../_shared/aturan.ts';
import { GalatHttp, json, layani } from '../_shared/http.ts';
import { klienAdmin, pastikanAnggota, penggunaDari, rahasiaToken } from '../_shared/supabase.ts';
import { bacaToken } from '../_shared/token.ts';

const MAKS_ANAK = 6;

async function pastikanAnak(admin: SupabaseClient, familyId: string, childId: unknown): Promise<string> {
  if (typeof childId !== 'string') throw new GalatHttp(400, 'childId wajib');
  const { data, error } = await admin.from('children').select('id').eq('id', childId).eq('family_id', familyId).maybeSingle();
  if (error) throw error;
  if (!data) throw new GalatHttp(404, 'anak tidak ditemukan di keluarga ini');
  return childId;
}

Deno.serve(
  layani(async (req) => {
    if (req.method !== 'POST') throw new GalatHttp(405, 'pakai POST');
    const admin = klienAdmin();
    const uid = await penggunaDari(req, admin);
    const body = await req.json().catch(() => ({}));
    const isi = await bacaToken(String(body.token ?? ''), rahasiaToken());
    if (!isi || isi.uid !== uid) throw new GalatHttp(401, 'sesi dasbor habis, masukkan PIN lagi');
    const fid = isi.fid;
    await pastikanAnggota(admin, fid, uid);

    switch (body.aksi) {
      case 'aturan': {
        const childId = await pastikanAnak(admin, fid, body.childId);
        const aturan = (body.aturan ?? {}) as Partial<AturanMasuk>;
        const salah = periksaAturanMasuk(aturan);
        if (salah.length) throw new GalatHttp(400, salah.join(', '));
        const { error } = await admin.from('schedule_rules').upsert(keBaris(childId, aturan as AturanMasuk));
        if (error) throw error;
        return json({ ok: true });
      }
      case 'bonus': {
        const childId = await pastikanAnak(admin, fid, body.childId);
        const menit = body.menit;
        if (!Number.isInteger(menit) || menit < 1 || menit > 240) throw new GalatHttp(400, 'bonus 1–240 menit');
        if (typeof body.tanggal !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.tanggal)) throw new GalatHttp(400, 'tanggal tidak valid');
        const { error } = await admin.from('bonus_time').insert({ child_id: childId, tanggal: body.tanggal, menit, diberi_oleh: uid });
        if (error) throw error;
        return json({ ok: true });
      }
      case 'tambah-anak': {
        const nama = typeof body.namaPanggilan === 'string' ? body.namaPanggilan.trim() : '';
        if (nama.length < 1 || nama.length > 20) throw new GalatHttp(400, 'nama panggilan 1–20 huruf');
        const { count, error: e1 } = await admin.from('children').select('id', { count: 'exact', head: true }).eq('family_id', fid);
        if (e1) throw e1;
        if ((count ?? 0) >= MAKS_ANAK) throw new GalatHttp(400, `maksimal ${MAKS_ANAK} anak per keluarga`);
        const { data, error } = await admin.from('children').insert({ family_id: fid, nama_panggilan: nama }).select('id').single();
        if (error) throw error;
        return json({ ok: true, childId: data.id });
      }
      case 'hapus-anak': {
        const childId = await pastikanAnak(admin, fid, body.childId);
        const { error } = await admin.from('children').delete().eq('id', childId);
        if (error) throw error;
        return json({ ok: true });
      }
      case 'provinsi': {
        const p = body.provinsi;
        if (p !== null && (typeof p !== 'string' || !/^[a-z-]{3,40}$/.test(p))) throw new GalatHttp(400, 'kode provinsi tidak valid');
        const { error } = await admin.from('families').update({ provinsi: p }).eq('id', fid);
        if (error) throw error;
        return json({ ok: true });
      }
      default:
        throw new GalatHttp(400, 'aksi tidak dikenal');
    }
  }),
);
