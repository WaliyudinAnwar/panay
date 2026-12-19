/** 38 provinsi, dengan kode berkas kalender sekolah (data/kalender-sekolah/<tahun-ajaran>/<kode>.json). */
export const DAFTAR_PROVINSI: { kode: string; nama: string }[] = [
  ['aceh', 'Aceh'], ['sumatera-utara', 'Sumatera Utara'], ['sumatera-barat', 'Sumatera Barat'], ['riau', 'Riau'],
  ['kepulauan-riau', 'Kepulauan Riau'], ['jambi', 'Jambi'], ['sumatera-selatan', 'Sumatera Selatan'],
  ['bangka-belitung', 'Kepulauan Bangka Belitung'], ['bengkulu', 'Bengkulu'], ['lampung', 'Lampung'],
  ['dki-jakarta', 'DKI Jakarta'], ['banten', 'Banten'], ['jawa-barat', 'Jawa Barat'], ['jawa-tengah', 'Jawa Tengah'],
  ['di-yogyakarta', 'DI Yogyakarta'], ['jawa-timur', 'Jawa Timur'], ['bali', 'Bali'],
  ['nusa-tenggara-barat', 'Nusa Tenggara Barat'], ['nusa-tenggara-timur', 'Nusa Tenggara Timur'],
  ['kalimantan-barat', 'Kalimantan Barat'], ['kalimantan-tengah', 'Kalimantan Tengah'],
  ['kalimantan-selatan', 'Kalimantan Selatan'], ['kalimantan-timur', 'Kalimantan Timur'],
  ['kalimantan-utara', 'Kalimantan Utara'], ['sulawesi-utara', 'Sulawesi Utara'], ['gorontalo', 'Gorontalo'],
  ['sulawesi-tengah', 'Sulawesi Tengah'], ['sulawesi-barat', 'Sulawesi Barat'], ['sulawesi-selatan', 'Sulawesi Selatan'],
  ['sulawesi-tenggara', 'Sulawesi Tenggara'], ['maluku', 'Maluku'], ['maluku-utara', 'Maluku Utara'],
  ['papua', 'Papua'], ['papua-barat', 'Papua Barat'], ['papua-barat-daya', 'Papua Barat Daya'],
  ['papua-tengah', 'Papua Tengah'], ['papua-pegunungan', 'Papua Pegunungan'], ['papua-selatan', 'Papua Selatan'],
].map(([kode, nama]) => ({ kode: kode!, nama: nama! }));
