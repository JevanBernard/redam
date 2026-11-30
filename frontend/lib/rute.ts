/**
 * Alamat internal untuk dua mode.
 * Hosting statis sederhana seperti Hugging Face Static Space hanya melayani berkas persis ("/coba/index.html"),
 * bukan folder ("/coba/"). Karena itu di mode statis semua tautan internal menunjuk ke index.html eksplisit.
 */
export const STATIS = process.env.NEXT_PUBLIC_REDAM_MODE === 'static';
const BASE = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

/** '/coba' -> '/coba/index.html'; '/teori#fase' -> '/teori/index.html#fase'; '/' -> '/index.html'. */
export function ruteUrl(href: string): string {
  if (!STATIS || /^(https?:|mailto:|#)/.test(href)) return href;
  const [jalur, hash] = href.split('#');
  const dasar = jalur.replace(/\/$/, '');
  return `${BASE}${dasar}/index.html${hash ? '#' + hash : ''}`;
}

/** Membandingkan path saat ini dengan tautan, tidak peduli trailing slash atau index.html. */
export function samaRute(path: string | null, href: string): boolean {
  const n = (s: string) => s.replace(/index\.html$/, '').replace(/\/$/, '') || '/';
  return !!path && n(path) === n(href);
}
