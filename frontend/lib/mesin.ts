'use client';
import { useEffect, useState } from 'react';

/** Klien untuk mesin Python di browser (Web Worker + Pyodide). Hanya dipakai pada versi statis. */
export type TahapMesin = 'diam' | 'python' | 'paket' | 'kode' | 'siap' | 'gagal';
export type StatusMesin = { tahap: TahapMesin; rinci: string; galat: string | null };

const awal: StatusMesin = { tahap: 'diam', rinci: '', galat: null };
let status: StatusMesin = awal;
let worker: Worker | null = null;
let seq = 0;
let siap: Promise<void> | null = null;
const tunggu = new Map<number, { ok: (v: any) => void; gagal: (e: Error) => void }>();
const pendengar = new Set<(s: StatusMesin) => void>();

function setStatus(s: StatusMesin) { status = s; pendengar.forEach((f) => f(s)); }

export class GalatMesin extends Error {
  constructor(pesan: string, public status = 500) { super(pesan); }
}

function basePath() {
  const b = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');
  return `${window.location.origin}${b}/`;
}

function buatWorker(): Worker {
  const w = new Worker(`${(process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '')}/redam-worker.js`);
  w.onmessage = (e: MessageEvent) => {
    const d = e.data;
    if (d.type === 'status') { setStatus({ tahap: d.tahap, rinci: d.rinci || '', galat: null }); return; }
    const t = tunggu.get(d.id); if (!t) return;
    tunggu.delete(d.id);
    if (d.ok) t.ok(d); else t.gagal(new GalatMesin(d.pesan, d.status));
  };
  w.onerror = () => {
    const pesan = 'Mesin Python gagal dimulai. Periksa koneksi internet (Python diunduh dari CDN) lalu muat ulang halaman.';
    setStatus({ tahap: 'gagal', rinci: '', galat: pesan });
    tunggu.forEach((t) => t.gagal(new GalatMesin(pesan)));
    tunggu.clear(); worker = null; siap = null;
  };
  return w;
}

function kirim(type: string, payload: unknown, transfer: Transferable[] = []): Promise<any> {
  if (!worker) worker = buatWorker();
  const id = ++seq;
  return new Promise((ok, gagal) => { tunggu.set(id, { ok, gagal }); worker!.postMessage({ id, type, payload }, transfer); });
}

/** Mulai (atau lanjutkan) memuat mesin. Aman dipanggil berkali-kali. */
export function mulaiMesin(): Promise<void> {
  if (siap) return siap;
  setStatus({ tahap: 'python', rinci: 'Menyiapkan…', galat: null });
  siap = kirim('init', { base: basePath() }).then(() => undefined).catch((e: Error) => {
    siap = null; worker?.terminate(); worker = null;
    setStatus({ tahap: 'gagal', rinci: '', galat: e.message || 'Mesin Python gagal dimulai.' });
    throw e;
  });
  return siap;
}

export async function panggilMesin(type: 'auto' | 'proses', payload: unknown) {
  await mulaiMesin();
  return kirim(type, payload);
}

export function useMesin(): StatusMesin & { ulangi: () => void } {
  const [s, setS] = useState<StatusMesin>(status);
  useEffect(() => {
    setS(status);
    pendengar.add(setS);
    return () => { pendengar.delete(setS); };
  }, []);
  return { ...s, ulangi: () => { mulaiMesin().catch(() => undefined); } };
}
