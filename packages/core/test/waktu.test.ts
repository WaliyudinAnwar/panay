import { describe, expect, it } from 'vitest';
import { TOLERANSI_JAM_MS, gabungMenitTerpakai, waktuTerpercaya } from '../src';

const T = Date.parse('2027-01-02T03:00:00Z');

describe('waktuTerpercaya', () => {
  it('memakai jam perangkat jika selisih kecil', () => {
    expect(waktuTerpercaya({ perangkat: T, selisihServerMs: 60_000 })).toEqual({
      waktu: T,
      sumber: 'perangkat',
      terkunci: false,
    });
  });

  it('memakai jam server jika jam perangkat dimajukan', () => {
    const maju = 3 * 24 * 3600_000;
    expect(waktuTerpercaya({ perangkat: T + maju, selisihServerMs: -maju })).toEqual({
      waktu: T,
      sumber: 'server',
      terkunci: false,
    });
  });

  it('mengunci jika jam mundur saat luring', () => {
    const h = waktuTerpercaya({ perangkat: T - TOLERANSI_JAM_MS - 1, terakhirDilihat: T });
    expect(h.terkunci).toBe(true);
  });

  it('tidak mengunci untuk mundur kecil (koreksi jam otomatis)', () => {
    expect(waktuTerpercaya({ perangkat: T - 60_000, terakhirDilihat: T }).terkunci).toBe(false);
  });
});

describe('gabungMenitTerpakai', () => {
  it('memakai nilai terbesar', () => {
    expect(gabungMenitTerpakai(30, 45)).toBe(45);
    expect(gabungMenitTerpakai(30, undefined)).toBe(30);
  });
});
