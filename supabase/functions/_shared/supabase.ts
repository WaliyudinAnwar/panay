import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { GalatHttp } from './http.ts';

function env(nama: string): string {
  const nilai = Deno.env.get(nama);
  if (!nilai) throw new Error(`variabel lingkungan ${nama} belum diisi`);
  return nilai;
}

/** Klien service role: melewati RLS, jadi setiap fungsi WAJIB memeriksa keanggotaan keluarga sendiri. */
export const klienAdmin = (): SupabaseClient =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

export const rahasiaToken = () => env('DASBOR_RAHASIA');

/** Ambil pengguna dari header Authorization (JWT orang tua). */
export async function penggunaDari(req: Request, admin: SupabaseClient): Promise<string> {
  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) throw new GalatHttp(401, 'harus masuk dulu');
  const { data, error } = await admin.auth.getUser(jwt);
  if (error || !data.user) throw new GalatHttp(401, 'sesi tidak sah');
  return data.user.id;
}

export async function pastikanAnggota(admin: SupabaseClient, familyId: string, userId: string): Promise<void> {
  const { data, error } = await admin
    .from('family_members')
    .select('user_id')
    .eq('family_id', familyId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new GalatHttp(403, 'bukan anggota keluarga ini');
}
