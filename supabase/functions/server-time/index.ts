// Jam server untuk pengaman jam di perangkat: aplikasi membandingkannya dengan jam HP.
import { json, layani } from '../_shared/http.ts';

Deno.serve(layani(async () => json({ waktu: Date.now() })));
