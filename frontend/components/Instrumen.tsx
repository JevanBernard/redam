'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Pill from './Pill';
import { BERANDA } from '@/lib/teks';

/**
 * Signature moment "Geser untuk meredam".
 * Spektrogram ilustrasi 64 × 16 piksel (kolom = waktu, baris = frekuensi log 60–8.000 Hz).
 * Garis cutoff digeser; piksel di luar pita lolos memudar dan SNR ideal dihitung dengan rumus
 * laporan (bagian 5): SNR = 10·log10( ΣPs / (ΣPs di luar pita + ΣPn di dalam pita) ).
 */

const C = 64, R = 16, SNR_MASUK = 5;
const TEPI = Array.from({ length: R + 1 }, (_, i) => 60 * Math.pow(8000 / 60, i / R));
type Skenario = 'tinggi' | 'rendah' | 'pita';
type Jenis = 'lowpass' | 'highpass';
const JENIS_AWAL: Record<Skenario, Jenis> = { tinggi: 'lowpass', rendah: 'highpass', pita: 'lowpass' };
const I = BERANDA.instrumen;

function acak(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function bangun(sk: Skenario) {
  const r = acak(17);
  const pusat = TEPI.slice(0, R).map((e, i) => Math.sqrt(e * TEPI[i + 1]));
  // selubung suku kata
  const env: number[] = [];
  let c = 0;
  while (c < C) {
    const L = 3 + Math.floor(r() * 5), jeda = Math.floor(r() * 3);
    for (let k = 0; k < L && c < C; k++, c++) env.push(Math.pow(Math.sin(Math.PI * (k + 0.5) / L), 1.4) * (0.6 + 0.4 * r()));
    for (let k = 0; k < jeda && c < C; k++, c++) env.push(0.02);
  }
  const desis = env.map((v, i) => (v < 0.1 && r() < 0.5) || (i % 11 === 7) ? 1 : 0);
  const bentuk = (f: number) => {
    const dasar = Math.exp(-Math.pow(Math.log(f / 160) / 0.55, 2)) * 1.0;
    const f1 = Math.exp(-Math.pow(Math.log(f / 600) / 0.35, 2)) * 0.55;
    const f2 = Math.exp(-Math.pow(Math.log(f / 1600) / 0.35, 2)) * 0.3;
    const f3 = Math.exp(-Math.pow(Math.log(f / 2800) / 0.3, 2)) * 0.12;
    return dasar + f1 + f2 + f3 + 0.004;
  };
  const s: number[][] = [], n: number[][] = [];
  for (let x = 0; x < C; x++) {
    s.push([]); n.push([]);
    for (let y = 0; y < R; y++) {
      const f = pusat[y];
      const fr = desis[x] && f > 3000 ? 0.05 * Math.exp(-Math.pow(Math.log(f / 5200) / 0.4, 2)) : 0;
      s[x].push(env[x] * bentuk(f) * (0.75 + 0.5 * r()) + fr);
      let v = 0;
      if (sk === 'tinggi') v = f > 3600 ? 0.8 + 0.4 * r() : f > 2800 ? 0.1 * r() : 0;
      else if (sk === 'rendah') v = f < 260 ? 0.8 + 0.4 * r() : f < 380 ? 0.12 * r() : 0;
      else v = f > 450 && f < 2600 ? (0.7 + 0.5 * r()) * (1 + 0.5 * Math.sin(x * 0.35)) : 0;
      n[x].push(v);
    }
  }
  // skala noise agar SNR masukan tepat 5 dB
  const Ts = s.flat().reduce((a, b) => a + b, 0), Tn = n.flat().reduce((a, b) => a + b, 0);
  const k = Ts / Math.pow(10, SNR_MASUK / 10) / Tn;
  for (const kol of n) for (let y = 0; y < R; y++) kol[y] *= k;
  // jumlah per baris untuk hitungan SNR cepat
  const sBaris = Array.from({ length: R }, (_, y) => s.reduce((a, kol) => a + kol[y], 0));
  const nBaris = Array.from({ length: R }, (_, y) => n.reduce((a, kol) => a + kol[y], 0));
  return { s, n, sBaris, nBaris, Ts };
}

/** cutoff = indeks tepi (1..R-1). low-pass meloloskan baris < cutoff, high-pass baris ≥ cutoff. */
function lolos(y: number, cut: number, j: Jenis) { return j === 'lowpass' ? y < cut : y >= cut; }
function snrIdeal(d: ReturnType<typeof bangun>, cut: number, j: Jenis) {
  let sBuang = 0, nLolos = 0;
  for (let y = 0; y < R; y++) { if (lolos(y, cut, j)) nLolos += d.nBaris[y]; else sBuang += d.sBaris[y]; }
  return 10 * Math.log10(d.Ts / (sBuang + nLolos));
}
const fmtF = (f: number) => (f < 1000 ? `${Math.round(f / 10) * 10} Hz` : `${(f / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} kHz`);
const fmtDb = (v: number) => v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function kurangiGerak() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function Instrumen() {
  const [sk, setSk] = useState<Skenario>('tinggi');
  const [jenis, setJenis] = useState<Jenis>('lowpass');
  const data = useMemo(() => bangun(sk), [sk]);
  const terbaik = useMemo(() => {
    let b = 1, v = -Infinity;
    for (let k = 1; k < R; k++) { const x = snrIdeal(data, k, jenis); if (x > v) { v = x; b = k; } }
    return b;
  }, [data, jenis]);
  const [cut, setCut] = useState(R - 1);
  const [disentuh, setDisentuh] = useState(false);
  const snr = snrIdeal(data, cut, jenis);
  const delta = snr - SNR_MASUK;

  const kanvas = useRef<HTMLCanvasElement>(null);
  const bingkai = useRef<HTMLDivElement>(null);
  const alfa = useRef<Float32Array>(new Float32Array(C * R).fill(1));
  const target = useRef({ cut, jenis, data });
  const raf = useRef<number>(0);
  const intro = useRef<number>(0);

  // ---------- gambar ----------
  const gambar = useCallback(() => {
    const cv = kanvas.current; if (!cv) return false;
    const ctx = cv.getContext('2d'); if (!ctx) return false;
    const { cut: k, jenis: j, data: d } = target.current;
    const W = cv.width, H = cv.height, dpr = W / cv.clientWidth || 1;
    const gap = 2.5 * dpr, cw = (W - gap) / C, ch = (H - gap) / R;
    ctx.clearRect(0, 0, W, H);
    let jalan = false;
    const instan = kurangiGerak();
    for (let x = 0; x < C; x++) {
      for (let y = 0; y < R; y++) {
        const i = x * R + y;
        const t = lolos(y, k, j) ? 1 : 0.07;
        const a = alfa.current[i];
        // gelombang: kolom kiri bergerak lebih dulu
        const laju = instan ? 1 : Math.min(1, 0.1 + 0.16 * (1 - x / C));
        const na = Math.abs(t - a) < 0.004 ? t : a + (t - a) * laju;
        if (na !== t) jalan = true;
        alfa.current[i] = na;
        const s = d.s[x][y], n = d.n[x][y], tot = s + n;
        const db = 10 * Math.log10(tot + 1e-6);
        const terang = Math.max(0, Math.min(1, (db + 26) / 26));
        if (terang < 0.05) continue;
        const porsiNoise = n / (tot + 1e-9);
        // suara: mint → lime; noise: bara
        const rS = 92 + (214 - 92) * terang, gS = 235 + (245 - 235) * terang, bS = 152 + (60 - 152) * terang;
        const r_ = rS + (240 - rS) * porsiNoise, g_ = gS + (118 - gS) * porsiNoise, b_ = bS + (80 - bS) * porsiNoise;
        ctx.globalAlpha = na * (0.25 + 0.75 * terang);
        ctx.fillStyle = `rgb(${r_ | 0},${g_ | 0},${b_ | 0})`;
        const px = gap + x * cw, py = gap + (R - 1 - y) * ch;
        ctx.beginPath();
        ctx.roundRect(px, py, cw - gap, ch - gap, Math.min(3 * dpr, cw / 4));
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    return jalan;
  }, []);

  const mulai = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const langkah = () => { if (gambar()) raf.current = requestAnimationFrame(langkah); };
    raf.current = requestAnimationFrame(langkah);
  }, [gambar]);

  // ukuran kanvas mengikuti wadah, DPR dibatasi 2
  useEffect(() => {
    const cv = kanvas.current, wadah = bingkai.current; if (!cv || !wadah) return;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
      for (let i = 0; i < alfa.current.length; i++) {
        const y = i % R; alfa.current[i] = lolos(y, target.current.cut, target.current.jenis) ? 1 : 0.07;
      }
      gambar();
    });
    ro.observe(wadah);
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current); };
  }, [gambar]);

  useEffect(() => { target.current = { cut, jenis, data }; mulai(); }, [cut, jenis, data, mulai]);

  // ---------- intro: sapuan sekali ketika terlihat ----------
  useEffect(() => {
    const el = bingkai.current; if (!el) return;
    if (kurangiGerak()) { setCut(terbaik); return; }
    let selesai = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || selesai) return;
      selesai = true; io.disconnect();
      const awal = R - 1, akhir = terbaik, durasi = 1500, t0 = performance.now() + 400;
      const tik = (t: number) => {
        const u = Math.min(1, Math.max(0, (t - t0) / durasi));
        const e_ = 1 - Math.pow(1 - u, 3);
        setCut(Math.round(awal + (akhir - awal) * e_));
        if (u < 1) intro.current = requestAnimationFrame(tik);
      };
      intro.current = requestAnimationFrame(tik);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(intro.current); };
    // hanya sekali saat mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ambilAlih = () => { cancelAnimationFrame(intro.current); setDisentuh(true); };
  const atur = (k: number) => { ambilAlih(); setCut(Math.max(1, Math.min(R - 1, k))); };

  // ---------- seret (kanvas & rel) ----------
  const seret = useRef(false);
  const dariY = (clientY: number) => {
    const el = bingkai.current; if (!el) return cut;
    const b = el.getBoundingClientRect();
    const u = 1 - (clientY - b.top) / b.height;          // 0 bawah, 1 atas
    return Math.round(u * R);
  };
  const turun = (e: React.PointerEvent) => { seret.current = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); atur(dariY(e.clientY)); };
  const gerak = (e: React.PointerEvent) => { if (seret.current) atur(dariY(e.clientY)); };
  const naik = () => { seret.current = false; };

  const tombol = (e: React.KeyboardEvent) => {
    const peta: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 };
    if (e.key in peta) { e.preventDefault(); atur(cut + peta[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); atur(1); }
    else if (e.key === 'End') { e.preventDefault(); atur(R - 1); }
  };

  const gantiSkenario = (v: Skenario) => {
    ambilAlih();
    const d = bangun(v), j = JENIS_AWAL[v];
    let b = 1, best = -Infinity;
    for (let k = 1; k < R; k++) { const x = snrIdeal(d, k, j); if (x > best) { best = x; b = k; } }
    setSk(v); setJenis(j); setCut(b);
  };
  const posisi = (k: number) => `${(1 - k / R) * 100}%`;
  const fCut = TEPI[cut];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-end lg:gap-10">
      {/* pembacaan */}
      <div className="order-2 lg:order-1">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <div><p className="label-mono mb-2 text-white/55">Letak noise</p>
          <Pill gelap kecil label="Letak noise pada ilustrasi" nilai={sk} onUbah={gantiSkenario}
            opsi={[{ nilai: 'tinggi', label: I.skenario.tinggi }, { nilai: 'rendah', label: I.skenario.rendah }, { nilai: 'pita', label: I.skenario.pita }]} /></div>
          <div><p className="label-mono mb-2 text-white/55">Filter</p>
          <Pill gelap kecil label="Jenis filter pada ilustrasi" nilai={jenis} onUbah={(v) => { setJenis(v); setDisentuh(true); }}
            opsi={[{ nilai: 'lowpass', label: 'Low-pass' }, { nilai: 'highpass', label: 'High-pass' }]} /></div>
        </div>
        <div className="mt-6 grid grid-cols-[auto_1fr] items-end gap-x-6 gap-y-1">
          <p className="label-mono text-white/55">SNR masukan</p>
          <p className="label-mono text-white/55">SNR ideal setelah filter</p>
          <p className="angka text-[clamp(1.75rem,1.2rem+2vw,2.5rem)] font-medium leading-none text-white/60">{fmtDb(SNR_MASUK)}</p>
          <p className="angka text-[clamp(3rem,2rem+4.5vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.04em] text-lime" aria-hidden>
            {fmtDb(snr)}<span className="ml-1 text-[0.4em] font-medium tracking-normal text-white/60">dB</span>
          </p>
        </div>
        <p className={`angka mt-3 inline-flex rounded-full px-3 py-1 text-[14px] font-semibold ${delta >= 0.05 ? 'bg-mint/15 text-mint' : delta <= -0.05 ? 'bg-bara-100/15 text-[#FF9C7A]' : 'bg-white/10 text-white/75'}`} aria-hidden>
          {delta >= 0 ? '+' : '−'}{fmtDb(Math.abs(delta))} dB · cutoff {fmtF(fCut)}
        </p>
        <p className="angka mt-3 flex items-center gap-2 text-[13px] text-white/60">
          <span className="h-[3px] w-5 rounded-full bg-mint" aria-hidden />
          {I.terbaik}: {fmtF(TEPI[terbaik])} · {fmtDb(snrIdeal(data, terbaik, jenis))} dB
          {cut !== terbaik && <button type="button" onClick={() => atur(terbaik)} className="tautan font-medium text-mint">ke sana</button>}
        </p>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-6 text-white/75" aria-live="polite">{I.pelajaran[sk]}</p>
      </div>

      {/* instrumen */}
      <figure className="order-1 min-w-0 lg:order-2">
        <div className="flex items-center justify-between pb-2">
          <figcaption className="label-mono text-white/55">{I.judul} · {jenis === 'lowpass' ? 'low-pass' : 'high-pass'}</figcaption>
          <span className="label-mono text-white/55" aria-hidden>8 kHz</span>
        </div>
        <div className="flex gap-3">
          <div ref={bingkai} className="relative aspect-[64/44] min-w-0 flex-1 cursor-ns-resize sm:aspect-[64/30] touch-pan-y select-none rounded-2xl bg-rimba-950/60 ring-1 ring-white/10"
            onPointerDown={turun} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={naik}>
            <canvas ref={kanvas} className="absolute inset-0 h-full w-full" aria-hidden />
            {/* garis cutoff */}
            <div className="pointer-events-none absolute inset-x-0 h-0 transition-[top] duration-150 ease-keluar motion-reduce:transition-none" style={{ top: posisi(cut) }} aria-hidden>
              <div className="h-[2px] -translate-y-1/2 bg-lime shadow-[0_0_14px_rgba(214,245,60,.7)]" />
              <span className="angka absolute left-2 -translate-y-[calc(100%+6px)] rounded-full bg-lime px-2 py-0.5 text-[11px] font-semibold text-rimba-900">{fmtF(fCut)}</span>
            </div>
          </div>
          {/* rel: pegangan yang bisa difokus */}
          <div className="relative w-11 shrink-0 touch-none rounded-full bg-white/[0.06] ring-1 ring-white/10"
            onPointerDown={turun} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={naik}>
            <span className="pointer-events-none absolute left-1/2 h-[3px] w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint" style={{ top: posisi(terbaik) }} aria-hidden />
            <div role="slider" tabIndex={0} aria-orientation="vertical" aria-label="Frekuensi cutoff ilustrasi"
              aria-valuemin={1} aria-valuemax={R - 1} aria-valuenow={cut}
              aria-valuetext={`cutoff ${fmtF(fCut)}, SNR ideal ${fmtDb(snr)} desibel`}
              onKeyDown={tombol}
              className={`absolute left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab place-items-center rounded-full bg-lime text-rimba-900 transition-[top] duration-150 ease-keluar active:cursor-grabbing motion-reduce:transition-none ${disentuh ? '' : 'animate-denyut'}`}
              style={{ top: posisi(cut) }}>
              <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden><path d="M7 1l5 5H2zM7 15l-5-5h10z" fill="currentColor" /></svg>
            </div>
          </div>
        </div>
        <div className="flex justify-between pr-14 pt-2 text-[11px] text-white/45" aria-hidden>
          <span>60 Hz · waktu →</span><span>{disentuh ? '' : I.petunjuk}</span>
        </div>
        <p className="mt-2 max-w-[60ch] text-[12.5px] leading-5 text-white/50">{I.catatan}</p>
      </figure>
    </div>
  );
}
