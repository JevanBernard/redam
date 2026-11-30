'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Pill from './Pill';
import { audioHasil, urlUnduh, type ProsesRes } from '@/lib/api';

type Jalur = 'bersih' | 'bernoise' | 'hasil';
const URUT: Jalur[] = ['bersih', 'bernoise', 'hasil'];
const NAMA: Record<Jalur, string> = { bersih: 'Suara bersih', bernoise: 'Bernoise', hasil: 'Hasil filter' };
const WARNA: Record<Jalur, string> = { bersih: '#2F6B55', bernoise: '#B2441F', hasil: '#0B3B2C' };
const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

/**
 * Pemutar A/B tanpa jeda: semua jalur diputar serentak lewat Web Audio API, berpindah jalur hanya
 * mengubah gain (crossfade 8 ms), sehingga posisi dan ritme tidak terputus.
 */
export default function PemutarAB({ token, tersedia, gelombang }: {
  token: string; tersedia: string[]; gelombang: ProsesRes['grafik']['gelombang'];
}) {
  const jalurAda = URUT.filter((j) => tersedia.includes(j));
  const [jalur, setJalur] = useState<Jalur>('hasil');
  const [main, setMain] = useState(false);
  const [siap, setSiap] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [posisi, setPosisi] = useState(0);
  const [durasi, setDurasi] = useState(0);

  const ctx = useRef<AudioContext | null>(null);
  const buf = useRef<Partial<Record<Jalur, AudioBuffer>>>({});
  const node = useRef<{ src: AudioBufferSourceNode; gain: GainNode; j: Jalur }[]>([]);
  const mulaiPada = useRef(0);
  const offset = useRef(0);
  const jalurRef = useRef<Jalur>('hasil');
  const raf = useRef(0);
  const kanvas = useRef<HTMLCanvasElement>(null);

  const henti = useCallback(() => {
    node.current.forEach(({ src }) => { src.onended = null; try { src.stop(); } catch { /* sudah berhenti */ } });
    node.current = [];
    cancelAnimationFrame(raf.current);
  }, []);

  // muat & decode semua jalur untuk token ini
  useEffect(() => {
    let batal = false;
    henti(); setMain(false); setSiap(false); setGalat(null); setPosisi(0); offset.current = 0;
    setJalur('hasil'); jalurRef.current = 'hasil';
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx.current || ctx.current.state === 'closed') ctx.current = new AC();
    const c = ctx.current;
    Promise.all(jalurAda.map(async (j) => {
      const r = await fetch(audioHasil(token, j));
      if (!r.ok) throw new Error('Audio sudah kedaluwarsa. Tekan Proses lagi.');
      return [j, await c.decodeAudioData(await r.arrayBuffer())] as const;
    })).then((hasil) => {
      if (batal) return;
      buf.current = Object.fromEntries(hasil);
      setDurasi(hasil[0][1].duration); setSiap(true);
    }).catch((e: Error) => { if (!batal) setGalat(e.message || 'Audio gagal dimuat.'); });
    return () => { batal = true; henti(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => () => {
    henti();
    const c = ctx.current; ctx.current = null;
    if (c && c.state !== 'closed') c.close().catch(() => { /* sudah tertutup */ });
  }, [henti]);

  const putarDari = useCallback(async (dari: number) => {
    const c = ctx.current; if (!c) return;
    if (c.state === 'suspended') await c.resume();
    henti();
    const t = c.currentTime + 0.03;
    node.current = jalurAda.flatMap((j) => {
      const b = buf.current[j]; if (!b) return [];
      const src = c.createBufferSource(); src.buffer = b;
      const gain = c.createGain(); gain.gain.value = j === jalurRef.current ? 1 : 0;
      src.connect(gain).connect(c.destination);
      src.start(t, dari);
      return [{ src, gain, j }];
    });
    mulaiPada.current = t - dari;
    if (node.current[0]) node.current[0].src.onended = () => { henti(); setMain(false); offset.current = 0; setPosisi(0); };
    setMain(true);
    const tik = () => { setPosisi(Math.max(0, c.currentTime - mulaiPada.current)); raf.current = requestAnimationFrame(tik); };
    raf.current = requestAnimationFrame(tik);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [henti, token]);

  const toggle = () => {
    const c = ctx.current; if (!c || !siap) return;
    if (main) { offset.current = Math.max(0, c.currentTime - mulaiPada.current); henti(); setMain(false); setPosisi(offset.current); }
    else putarDari(offset.current >= durasi - 0.05 ? 0 : offset.current);
  };

  const ganti = (j: Jalur) => {
    setJalur(j); jalurRef.current = j;
    const c = ctx.current; if (!c) return;
    node.current.forEach(({ gain, j: k }) => {
      gain.gain.cancelScheduledValues(c.currentTime);
      gain.gain.setTargetAtTime(k === j ? 1 : 0, c.currentTime, 0.008);
    });
  };
  const tukar = () => ganti(jalur === 'hasil' ? 'bernoise' : 'hasil');

  const lompat = (u: number) => {
    const t = Math.max(0, Math.min(durasi, u * durasi));
    offset.current = t; setPosisi(t);
    if (main) putarDari(t);
  };

  // gambar bentuk gelombang jalur aktif + progres
  useEffect(() => {
    const cv = kanvas.current; if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); if (!g) return;
    const d = gelombang[jalur] || gelombang.hasil;
    const n = d.max.length, bw = W / n, tengah = H / 2;
    const batasX = durasi ? (posisi / durasi) * W : 0;
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const x = i * bw;
      g.fillStyle = x <= batasX ? WARNA[jalur] : 'rgba(11,59,44,.18)';
      const atas = tengah - Math.max(0.5, d.max[i] * tengah * 0.95), bawah = tengah - Math.min(-0.5, d.min[i] * tengah * 0.95);
      g.fillRect(x, atas, Math.max(1, bw - 0.4 * dpr), bawah - atas);
    }
    g.fillStyle = '#0B3B2C'; g.fillRect(batasX - dpr, 0, 2 * dpr, H);
  }, [gelombang, jalur, posisi, durasi]);

  const geserTombol = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); lompat((posisi + 0.5) / durasi); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); lompat((posisi - 0.5) / durasi); }
    if (e.key === 'Home') { e.preventDefault(); lompat(0); }
  };

  return (
    <section aria-label="Pemutar audio A/B" className="kartu p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={toggle} disabled={!siap} aria-label={main ? 'Jeda' : 'Putar'}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lime text-rimba-900 transition-transform duration-200 ease-keluar hover:scale-105 active:scale-95 disabled:opacity-50">
          {main
            ? <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><rect x="2" width="3.5" height="14" rx="1" fill="currentColor" /><rect x="8.5" width="3.5" height="14" rx="1" fill="currentColor" /></svg>
            : <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden><path d="M2 1.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L3.5.64A1 1 0 0 0 2 1.5z" fill="currentColor" /></svg>}
        </button>
        <Pill kecil label="Jalur audio yang terdengar" nilai={jalur} onUbah={ganti}
          opsi={jalurAda.map((j) => ({ nilai: j, label: NAMA[j] }))} />
        <button type="button" onClick={tukar} disabled={!siap}
          className="tombol-garis min-h-[36px] border-rimba/20 px-3.5 py-1.5 text-[13px] text-rimba hover:bg-rimba/5 disabled:opacity-50">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M1 4h10l-2.5-2.5M13 10H3l2.5 2.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Tukar A/B
        </button>
        <a href={urlUnduh(token)} download="redam_hasil.wav"
          className="tombol-garis min-h-[36px] border-rimba/20 px-3.5 py-1.5 text-[13px] text-rimba hover:bg-rimba/5 sm:ml-auto">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M7 1v8M3.5 6 7 9.5 10.5 6M2 12.5h10" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Unduh WAV
        </a>
      </div>

      <div className="mt-4">
        <div role="slider" tabIndex={0} aria-label="Posisi pemutaran" aria-valuemin={0} aria-valuemax={Math.round(durasi * 10) / 10}
          aria-valuenow={Math.round(posisi * 10) / 10} aria-valuetext={`${mmss(posisi)} dari ${mmss(durasi)}, ${NAMA[jalur]}`}
          onKeyDown={geserTombol}
          onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); lompat((e.clientX - b.left) / b.width); }}
          className="relative h-16 cursor-pointer rounded-xl bg-kertas/70">
          <canvas ref={kanvas} className="absolute inset-0 h-full w-full" aria-hidden />
          {!siap && !galat && <span className="absolute inset-0 grid place-items-center teks-kecil">Memuat audio…</span>}
        </div>
        <div className="angka mt-1.5 flex justify-between text-[12px] text-tinta-60">
          <span>{mmss(posisi)}</span>
          <span>Sedang terdengar: <b className="font-semibold" style={{ color: WARNA[jalur] }}>{NAMA[jalur]}</b></span>
          <span>{mmss(durasi)}</span>
        </div>
      </div>
      {galat && <p role="alert" className="mt-3 rounded-xl bg-bara-100 px-3 py-2 text-[13px] text-tinta">{galat}</p>}
    </section>
  );
}
