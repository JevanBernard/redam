import { mulaiMesin, panggilMesin } from './mesin';

/**
 * Dua mode, antarmuka sama:
 *  - 'server': memanggil backend FastAPI di NEXT_PUBLIC_API_URL (pengembangan lokal atau hosting berbayar).
 *  - 'static': seluruh perhitungan Python berjalan di browser (Pyodide). Dipakai untuk Space Static di Hugging Face.
 * Mode statis dipilih saat build dengan NEXT_PUBLIC_REDAM_MODE=static (lihat `npm run build:static`).
 */
export const MODE: 'server' | 'static' = process.env.NEXT_PUBLIC_REDAM_MODE === 'static' ? 'static' : 'server';
export const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7860').replace(/\/$/, '');
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');
/** Tempat perhitungan berlangsung, untuk teks antarmuka. */
export const LOKASI_HITUNG = MODE === 'static' ? 'di browser Anda' : 'di server';

export type Item = {
  id: string; kelompok: 'clean' | 'noise' | 'noisy'; file: string; file_asli: string; durasi_s: number;
  laporan?: string | null; kategori?: Kategori; energi_pita?: [number, number, number];
};
export type Kategori = 'rendah' | 'pita_suara' | 'tinggi' | 'campuran';
export type Jenis = 'lowpass' | 'highpass' | 'bandpass';
export type FilterSpec = {
  keluarga: 'fir' | 'iir' | 'fir_optimal'; jenis?: Jenis; cutoff_hz?: number[];
  window?: 'boxcar' | 'hann' | 'hamming' | 'blackman'; N?: number | null;
  tipe?: 'butter' | 'cheby1' | 'cheby2' | 'ellip'; orde?: number;
  penerapan?: 'kausal' | 'kausal_kompensasi' | 'zero_phase';
};
export type Masukan = { mode: 'dataset' | 'noisy'; clean_id?: string; noise_id?: string; noisy_id?: string; snr_db: number };
export type AutoRes = {
  snr_masukan: number; jenis: Jenis; cutoff_hz: number[]; snr_ideal: number; filter_membantu: boolean;
  kandidat: Record<Jenis, { cutoff_hz: number[]; snr_ideal: number }>;
  kurva: { lowpass: { f: number; snr: number }[]; highpass: { f: number; snr: number }[] };
  rekomendasi: { fir: FilterSpec; iir: FilterSpec; fir_optimal: FilterSpec };
};
export type ProsesRes = {
  mode: 'dataset' | 'noisy';
  filter: { deskripsi: string; stabil: boolean; struktur: string; koefisien: number; perkalian_per_sampel: number; latensi_ms: number | null; real_time: boolean };
  metrik: Record<string, number | null>;
  grafik: {
    spektrum: { f: number[]; bernoise: number[]; hasil: number[]; bersih?: number[]; noise?: number[] };
    respons: { f: number[]; db: number[]; delay_ms: number[] };
    pole_zero: { zeros: number[][]; poles: number[][]; pole_maks: number } | null;
    gain_optimal: { f: number[]; g: number[] } | null;
    spektrogram: { n_f: number; n_t: number; durasi_s: number; fmax: number; vmin_db: number; vmax_db: number; bernoise: string; hasil: string };
    gelombang: Record<string, { min: number[]; max: number[] }>;
  };
  audio: { token: string; tersedia: string[] };
  waktu_proses_ms: number;
};

type DataRes = { sumber: string; sintetis?: boolean; items: Item[] };

// ---------------------------------------------------------------- mode server
async function kirim<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  } catch {
    throw new Error('Server belum bisa dihubungi. Jika baru dibuka, server sedang dinyalakan; coba lagi dalam 30 detik.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data?.detail) ? 'Parameter tidak valid: ' + data.detail.map((d: { msg: string }) => d.msg).join('; ') : null;
    throw new Error(data?.pesan || detail || `Permintaan gagal (${res.status}).`);
  }
  return data as T;
}

// ---------------------------------------------------------------- mode statis
let metaCache: Promise<DataRes> | null = null;
function muatMeta(): Promise<DataRes> {
  if (!metaCache) {
    metaCache = fetch(`${BASE_PATH}/data/metadata.json`).then(async (r) => {
      if (!r.ok) throw new Error(`Daftar data tidak ditemukan (HTTP ${r.status}). Jalankan "npm run build:static" lagi.`);
      return r.json();
    }).catch((e) => { metaCache = null; throw e; });
  }
  return metaCache;
}

const blobAudio = new Map<string, Record<string, string>>();
let nomorBlob = 0;
function simpanBlob(audio: Record<string, ArrayBuffer>): string {
  blobAudio.forEach((m) => Object.values(m).forEach((u) => URL.revokeObjectURL(u)));   // hanya hasil terbaru yang disimpan
  blobAudio.clear();
  const token = `blob${++nomorBlob}`;
  blobAudio.set(token, Object.fromEntries(Object.entries(audio).map(([k, b]) => [k, URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))])));
  return token;
}

// ---------------------------------------------------------------- antarmuka bersama
export const ambilData = async (kelompok: string): Promise<DataRes> => {
  if (MODE === 'server') return kirim<DataRes>(`/api/data?kelompok=${kelompok}`);
  const d = await muatMeta();
  return { ...d, items: d.items.filter((i) => i.kelompok === kelompok) };
};

/** Memulai mesin (statis) atau membangunkan server (server). */
export const bangunkan = (): Promise<boolean> => {
  if (MODE === 'static') return mulaiMesin().then(() => true, () => false);
  return fetch(API + '/api/health').then((r) => r.ok).catch(() => false);
};

export const audioData = (id: string) => {
  if (MODE === 'server') return `${API}/api/data/${id}/audio`;
  const [kelompok, nomor] = id.split('-');
  return `${BASE_PATH}/data/${kelompok}/${nomor}.wav`;
};

export const audioHasil = (token: string, jenis: string) =>
  MODE === 'server' ? `${API}/api/result/${token}/${jenis}` : blobAudio.get(token)?.[jenis] || '';

/** Alamat untuk tombol unduh (server: Content-Disposition attachment; statis: blob lokal). */
export const urlUnduh = (token: string, jenis = 'hasil') =>
  MODE === 'server' ? `${API}/api/result/${token}/${jenis}?unduh=1` : audioHasil(token, jenis);

export const auto = async (m: Masukan): Promise<AutoRes> => {
  if (MODE === 'server') return kirim<AutoRes>('/api/auto', { method: 'POST', body: JSON.stringify(m) });
  return (await panggilMesin('auto', m)).hasil as AutoRes;
};

export const proses = async (m: Masukan, filter: FilterSpec): Promise<ProsesRes> => {
  if (MODE === 'server') return kirim<ProsesRes>('/api/process', { method: 'POST', body: JSON.stringify({ ...m, filter }) });
  const r = await panggilMesin('proses', { ...m, filter });
  const token = simpanBlob(r.audio);
  return { ...r.hasil, audio: { token, tersedia: Object.keys(r.audio) } } as ProsesRes;
};

export { KATEGORI as namaKategori } from './teks';
export const fmt = (v: number | null | undefined, d = 2) =>
  v === null || v === undefined ? '–' : v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtTanda = (v: number | null | undefined, d = 2) =>
  v === null || v === undefined ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), d);
