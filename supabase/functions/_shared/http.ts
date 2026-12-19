export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

export const gagal = (pesan: string, status = 400) => json({ galat: pesan }, status);

export class GalatHttp extends Error {
  constructor(public status: number, pesan: string) {
    super(pesan);
  }
}

/** Bungkus handler: tangani preflight CORS dan ubah GalatHttp jadi respons JSON. */
export function layani(handler: (req: Request) => Promise<Response>): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof GalatHttp) return gagal(e.message, e.status);
      console.error(e);
      return gagal('terjadi kesalahan di server', 500);
    }
  };
}
