import { type DataKalender, gabungKalender } from '@panay/core';
import libur2026 from '../../../data/libur/2026.json';
import libur2027 from '../../../data/libur/2027.json';

/** Data libur yang dibundel ke aplikasi (ikut tersimpan untuk luring). */
export const kalender: DataKalender = gabungKalender(libur2026, libur2027);
