import { type DataKalender, gabungKalender } from '@panay/core';
import libur2027 from '../../../data/libur/2027.json';

/** Data libur yang dibundel ke aplikasi (ikut tersimpan untuk luring). */
export const kalender: DataKalender = gabungKalender(libur2027);
