'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Pill from '@/components/Pill';
import Info from '@/components/Info';
import PemutarAB from '@/components/PemutarAB';
import { GrafikDelay, GrafikRespons, GrafikSpektrum, Gelombang, KurvaSNR, PoleZero, Spektrogram } from '@/components/Grafik';
import {
  LOKASI_HITUNG, MODE, ambilData, audioData, auto, bangunkan, fmt, fmtTanda, namaKategori, proses,
  type AutoRes, type FilterSpec, type Item, type Jenis, type Kategori, type Masukan, type ProsesRes,
} from '@/lib/api';
import { COBA, TOOLTIP } from '@/lib/teks';
import { useMesin } from '@/lib/mesin';

type Mode = 'dataset' | 'noisy';
type CaraFilter = 'otomatis' | 'manual';
type PilihanAuto = 'fir_optimal' | 'fir' | 'iir';
type Tab = 'spektrum' | 'spektrogram' | 'respons' | 'fase' | 'gelombang';
const NAMA_JENIS: Record<Jenis, string> = { lowpass: 'Low-pass', highpass: 'High-pass', bandpass: 'Band-pass' };

/* ---------------- pratinjau: satu audio untuk seluruh daftar ---------------- */
function useSatuAudio() {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [aktif, setAktif] = useState<string | null>(null);
  useEffect(() => () => ref.current?.pause(), []);
  const putar = useCallback((id: string, url: string) => {
    if (!ref.current) { ref.current = new Audio(); ref.current.onended = () => setAktif(null); }
    const a = ref.current;
    if (aktif === id) { a.pause(); setAktif(null); return; }
    a.src = url; a.currentTime = 0; a.play().catch(() => setAktif(null)); setAktif(id);
  }, [aktif]);
  const berhenti = useCallback(() => { ref.current?.pause(); setAktif(null); }, []);
  return { aktif, putar, berhenti };
}

function TombolPutar({ main, onClick, label }: { main: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={main}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors ${main ? 'bg-rimba text-lime' : 'bg-kertas text-rimba hover:bg-mint-100'}`}>
      {main
        ? <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><rect width="3.5" height="10" rx=".8" fill="currentColor" /><rect x="6.5" width="3.5" height="10" rx=".8" fill="currentColor" /></svg>
        : <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden><path d="M0 0L10 6L0 12z" fill="currentColor" /></svg>}
    </button>
  );
}

function BarPita({ e }: { e: [number, number, number] }) {
  const t = `di bawah 300 Hz ${fmt(e[0], 1)}%, 300–3.400 Hz ${fmt(e[1], 1)}%, di atas 3.400 Hz ${fmt(e[2], 1)}%`;
  return (
    <span className="flex h-2 w-16 shrink-0 overflow-hidden rounded-full bg-kertas-2 sm:w-20" role="img" aria-label={`Sebaran energi: ${t}`} title={t}>
      <span style={{ width: `${e[0]}%` }} className="bg-rimba" />
      <span style={{ width: `${e[1]}%` }} className="bg-mint" />
      <span style={{ width: `${e[2]}%` }} className="bg-lime-600" />
    </span>
  );
}

function DaftarData({ items, pilih, onPilih, judul, audio, cari, memuat }: {
  items: Item[]; pilih?: string; onPilih: (id: string) => void; judul: string;
  audio: ReturnType<typeof useSatuAudio>; cari?: boolean; memuat?: boolean;
}) {
  const [q, setQ] = useState('');
  const tampil = items.filter((i) => !q || i.file.toLowerCase().includes(q.toLowerCase()));
  const nama = (it: Item) => it.file.split('/')[1];
  return (
    <fieldset>
      <legend className="sr-only">{judul}</legend>
      {cari && (
        <label className="mb-2 block">
          <span className="sr-only">Cari {judul.toLowerCase()}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama file, misalnya 1.wav" className="kolom-isian" type="search" />
        </label>
      )}
      <ul className="gulir-tipis max-h-60 overflow-y-auto rounded-2xl border border-rimba/10">
        {memuat && Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="flex items-center gap-3 border-b border-rimba/5 px-3 py-2.5 last:border-0">
            <span className="h-9 w-9 animate-pulse rounded-full bg-kertas-2" /><span className="h-3 w-28 animate-pulse rounded bg-kertas-2" />
          </li>
        ))}
        {tampil.map((it) => {
          const dipilih = pilih === it.id;
          return (
            <li key={it.id} className={`flex items-center gap-3 border-b border-rimba/5 px-3 py-2 transition-colors last:border-0 ${dipilih ? 'bg-mint-100' : 'hover:bg-kertas/60'}`}>
              <TombolPutar main={audio.aktif === it.id} onClick={() => audio.putar(it.id, audioData(it.id))} label={`Dengar pratinjau ${nama(it)}`} />
              <label className="flex min-h-[36px] min-w-0 flex-1 cursor-pointer items-center gap-2">
                <input type="radio" name={judul} checked={dipilih} onChange={() => onPilih(it.id)} className="h-4 w-4 accent-rimba" />
                <span className="truncate text-[14px] font-medium text-tinta">{nama(it)}</span>
                {it.laporan && <span className="shrink-0 rounded-full bg-lime px-2 py-0.5 text-[11px] font-semibold text-rimba-900">{it.laporan}</span>}
              </label>
              {it.energi_pita && <BarPita e={it.energi_pita} />}
            </li>
          );
        })}
        {!memuat && tampil.length === 0 && <li className="px-3 py-4 teks-kecil">Tidak ada file yang cocok.</li>}
      </ul>
    </fieldset>
  );
}

function Langkah({ no, judul, info, aksi, children }: { no: string; judul: string; info?: keyof typeof TOOLTIP; aksi?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="kartu p-5" aria-labelledby={`langkah-${no}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 id={`langkah-${no}`} className="flex items-center gap-2.5 judul-kartu">
          <span className="angka label-mono text-rimba-500">{no}</span>{judul}{info && <Info k={info} />}
        </h2>
        {aksi}
      </div>
      {children}
    </section>
  );
}

function Metrik({ label, nilai, info, sorot, buruk, kecil, anak }: { label: string; nilai: string; info?: keyof typeof TOOLTIP; sorot?: boolean; buruk?: boolean; kecil?: string; anak?: React.ReactNode }) {
  return (
    <div className={`flex h-full flex-col justify-between rounded-[18px] p-4 ${sorot ? (buruk ? 'bg-bara-100' : 'bg-mint') : 'bg-white shadow-kartu'}`}>
      <p className={`flex items-center gap-1.5 text-[13px] ${sorot ? 'font-medium text-rimba-900/80' : 'text-tinta-60'}`}>{label}{info && <Info k={info} />}</p>
      {anak}
      <div>
        <p className={`angka mt-2 font-semibold tracking-[-0.03em] ${sorot ? 'text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] leading-none' : 'text-[24px] leading-tight'} ${buruk ? 'text-bara' : sorot ? 'text-rimba-900' : 'text-tinta'}`}>{nilai}</p>
        {kecil && <p className={`mt-1 text-[13px] leading-5 ${sorot ? 'text-rimba-900/75' : 'text-tinta-60'}`}>{kecil}</p>}
      </div>
    </div>
  );
}

/** Dua batang SNR sebelum/sesudah, skala 0–40 dB, mengisi kartu sorotan. */
function BatangSNR({ masuk, keluar }: { masuk: number; keluar: number }) {
  const w = (v: number) => `${Math.max(2, Math.min(100, (v / 40) * 100))}%`;
  return (
    <div className="my-4 grid gap-2" aria-hidden>
      {[['Bernoise', masuk, 'bg-rimba-900/25'], ['Hasil', keluar, 'bg-rimba-900']].map(([k, v, c]) => (
        <div key={k as string} className="grid grid-cols-[64px_1fr] items-center gap-2 text-[12px] text-rimba-900/70">
          <span>{k}</span>
          <span className="h-2.5 rounded-full bg-rimba-900/10"><span className={`block h-full rounded-full ${c} transition-[width] duration-700 ease-keluar`} style={{ width: w(v as number) }} /></span>
        </div>
      ))}
    </div>
  );
}

function Pesan({ children, aksi }: { children: React.ReactNode; aksi?: React.ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-bara-100 px-4 py-3 text-[14px] text-tinta">
      <span className="flex-1">{children}</span>{aksi}
    </div>
  );
}

export default function Coba() {
  const audio = useSatuAudio();
  const [mode, setMode] = useState<Mode>('dataset');
  const [clean, setClean] = useState<Item[]>([]);
  const [noise, setNoise] = useState<Item[]>([]);
  const [noisy, setNoisy] = useState<Item[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [sintetis, setSintetis] = useState(false);
  const [muatErr, setMuatErr] = useState<string | null>(null);
  const [kat, setKat] = useState<Kategori | 'semua'>('semua');
  const [cleanId, setCleanId] = useState<string>();
  const [noiseId, setNoiseId] = useState<string>();
  const [noisyId, setNoisyId] = useState<string>();
  const [snr, setSnr] = useState(5);
  const [cara, setCara] = useState<CaraFilter>('otomatis');
  const [rek, setRek] = useState<AutoRes | null>(null);
  const [rekErr, setRekErr] = useState<string | null>(null);
  const [pilAuto, setPilAuto] = useState<PilihanAuto>('fir_optimal');
  const [manual, setManual] = useState<FilterSpec>({ keluarga: 'fir', jenis: 'lowpass', cutoff_hz: [2800], window: 'blackman', N: null, tipe: 'butter', orde: 4, penerapan: 'kausal_kompensasi' });
  const [hasil, setHasil] = useState<ProsesRes | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('spektrum');
  const judulHasil = useRef<HTMLHeadingElement>(null);
  const mesin = useMesin();
  const mesinSiap = MODE === 'server' || mesin.tahap === 'siap';

  const muat = useCallback(() => {
    setMemuat(true); setMuatErr(null);
    bangunkan();
    Promise.all([ambilData('clean'), ambilData('noise'), ambilData('noisy')])
      .then(([c, n, y]) => {
        setClean(c.items); setNoise(n.items); setNoisy(y.items); setSintetis(!!c.sintetis);
        setCleanId((v) => v || c.items.find((i) => i.laporan)?.id || c.items[0]?.id);
        setNoiseId((v) => v || n.items.find((i) => i.laporan === 'S2')?.id || n.items[0]?.id);
        setNoisyId((v) => v || y.items.find((i) => i.laporan)?.id || y.items[0]?.id);
      })
      .catch((e: Error) => setMuatErr(e.message))
      .finally(() => setMemuat(false));
  }, []);
  useEffect(() => { muat(); }, [muat]);

  const masukan: Masukan | null = useMemo(() => {
    if (mode === 'dataset') return cleanId && noiseId ? { mode, clean_id: cleanId, noise_id: noiseId, snr_db: snr } : null;
    return noisyId ? { mode, noisy_id: noisyId, snr_db: 5 } : null;
  }, [mode, cleanId, noiseId, noisyId, snr]);

  useEffect(() => {
    if (!masukan) return;
    setRek(null); setRekErr(null);
    const t = setTimeout(() => {
      auto(masukan).then((r) => {
        setRek(r);
        setManual((m) => ({ ...m, jenis: r.jenis, cutoff_hz: r.cutoff_hz }));
      }).catch((e: Error) => setRekErr(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [masukan]);

  const spec: FilterSpec | null = cara === 'otomatis' ? (rek ? rek.rekomendasi[pilAuto] : null) : manual;

  // validasi di antarmuka (server tetap memvalidasi ulang)
  const salahManual = useMemo(() => {
    if (cara !== 'manual' || manual.keluarga === 'fir_optimal') return null;
    const c = manual.cutoff_hz || [];
    if (c.some((v) => !Number.isFinite(v) || v <= 10 || v >= 7950)) return 'Cutoff harus di antara 10 Hz dan 7.950 Hz (di bawah frekuensi Nyquist 8.000 Hz).';
    if (manual.jenis === 'bandpass' && c[0] >= c[1] - 50) return 'Batas bawah band-pass harus lebih kecil dari batas atas, selisih minimal 50 Hz.';
    if (manual.keluarga === 'fir' && manual.N && (manual.N < 31 || manual.N > 8001)) return 'Panjang N FIR harus 31 sampai 8.001.';
    return null;
  }, [cara, manual]);

  const jalankan = async () => {
    if (!masukan || !spec || salahManual) return;
    audio.berhenti();
    setSibuk(true); setErr(null);
    try {
      const r = await proses(masukan, spec);
      setHasil(r);
      requestAnimationFrame(() => {
        const h = judulHasil.current; if (!h) return;
        if (window.matchMedia('(max-width: 1023px)').matches) {
          h.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        }
        h.focus({ preventScroll: true });
      });
    } catch (e) { setErr((e as Error).message); } finally { setSibuk(false); }
  };

  const noiseTampil = noise.filter((n) => kat === 'semua' || n.kategori === kat);
  const acak = () => {
    const pilihDari = (a: Item[]) => a[Math.floor(Math.random() * a.length)]?.id;
    if (mode === 'noisy') { setNoisyId(pilihDari(noisy)); return; }
    setCleanId(pilihDari(clean)); setNoiseId(pilihDari(noiseTampil.length ? noiseTampil : noise));
  };
  const ubahManual = (p: Partial<FilterSpec>) => setManual((m) => ({ ...m, ...p }));
  const setCutoff = (i: number, v: number) => setManual((m) => { const c = [...(m.cutoff_hz || [])]; c[i] = v; return { ...m, cutoff_hz: c }; });
  const ubahJenis = (j: Jenis) => setManual((m) => ({
    ...m, jenis: j,
    cutoff_hz: j === 'bandpass' ? [m.cutoff_hz?.[0] && m.cutoff_hz[0] < 1000 ? m.cutoff_hz[0] : 100, 3000] : [m.cutoff_hz?.[0] || (j === 'highpass' ? 100 : 2800)],
  }));

  const m = hasil?.metrik;
  const d = m ? (hasil!.mode === 'dataset' ? m.delta_snr : m.delta_snr_perkiraan) : null;
  const alasanBuruk = hasil && (d ?? 0) < 0
    ? hasil.filter.struktur === 'IIR kausal' && hasil.filter.deskripsi.endsWith(', kausal')
      ? 'SNR turun karena fase IIR kausal menggeser bentuk gelombang. Coba “Kausal + kompensasi” atau “Zero-phase”.'
      : 'SNR turun: filter ini membuang lebih banyak suara daripada noise. Lihat tab Respons filter, lalu geser cutoff atau coba FIR optimal.'
    : null;

  return (
    <>
      <Nav />
      <main id="isi" className="mx-auto max-w-[1240px] px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-h1 font-semibold text-rimba">{COBA.judul}</h1>
            <p className="mt-3 max-w-[56ch] text-[16px] leading-7 text-tinta-60">{COBA.sub}</p>
          </div>
          <Pill label={COBA.modeLabel} nilai={mode} onUbah={(v) => { setMode(v); setHasil(null); audio.berhenti(); }}
            opsi={[{ nilai: 'dataset', label: COBA.mode.dataset }, { nilai: 'noisy', label: COBA.mode.noisy }]} />
        </div>

        {MODE === 'static' && mesin.tahap !== 'siap' && (
          <div role={mesin.tahap === 'gagal' ? 'alert' : 'status'} aria-live="polite"
            className={`mb-6 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-[14px] ${mesin.tahap === 'gagal' ? 'bg-bara-100 text-tinta' : 'border border-rimba/15 bg-white text-tinta-60'}`}>
            {mesin.tahap !== 'gagal' && <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-rimba/20 border-t-rimba" aria-hidden />}
            <span className="flex-1">
              {mesin.tahap === 'gagal' ? mesin.galat
                : <><b className="font-semibold text-tinta">Menyiapkan mesin Python di browser Anda.</b> {mesin.rinci || 'Menyiapkan…'} Butuh beberapa detik sampai puluhan detik tergantung koneksi; mesin hanya dimuat sekali per kunjungan.</>}
            </span>
            {mesin.tahap === 'gagal' && <button type="button" onClick={mesin.ulangi} className="tombol-garis min-h-[36px] border-rimba/25 py-1.5 text-[13px] text-rimba">Coba lagi</button>}
          </div>
        )}
        {sintetis && <p className="mb-6 rounded-2xl border border-rimba/15 bg-white px-4 py-3 text-[14px] text-tinta-60"><b className="font-semibold text-tinta">Data contoh.</b> {COBA.sintetis}</p>}
        {muatErr && <div className="mb-6"><Pesan aksi={<button type="button" onClick={muat} className="tombol-garis min-h-[36px] border-rimba/25 py-1.5 text-[13px] text-rimba">Coba lagi</button>}>{muatErr}</Pesan></div>}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-8">
          {/* ---------- kontrol ---------- */}
          <div className="flex flex-col gap-4">
            {mode === 'dataset' ? (
              <>
                <Langkah no="01" judul="Suara bersih" aksi={
                  <button type="button" onClick={acak} aria-label={COBA.acakLabel} disabled={memuat}
                    className="tombol-garis min-h-[36px] border-rimba/20 px-3 py-1 text-[13px] text-rimba hover:bg-rimba/5">
                    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M1 3.5h2.5c3.5 0 3.5 7 7 7H13m0 0-2-2m2 2-2 2M1 10.5h2.5c1.2 0 2-.8 2.6-1.8M13 3.5h-2.5c-1.2 0-2 .8-2.6 1.8M13 3.5l-2-2m2 2-2 2" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {COBA.acak}
                  </button>
                }>
                  <p className="teks-kecil mb-3">{clean.length || '–'} rekaman ucapan tanpa noise. Tekan ▶ untuk mendengar.</p>
                  <DaftarData items={clean} pilih={cleanId} onPilih={setCleanId} judul="Suara bersih" audio={audio} cari memuat={memuat} />
                </Langkah>
                <Langkah no="02" judul="Noise" info="kategori">
                  <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Saring noise per kategori">
                    {(['semua', 'rendah', 'pita_suara', 'tinggi', 'campuran'] as const).map((k) => (
                      <button key={k} type="button" onClick={() => setKat(k)} aria-pressed={kat === k}
                        className={`min-h-[34px] rounded-full px-3 text-[13px] font-medium transition-colors ${kat === k ? 'bg-rimba text-white' : 'bg-kertas text-tinta-60 hover:text-tinta'}`}>
                        {k === 'semua' ? 'Semua' : namaKategori[k]}
                      </button>
                    ))}
                  </div>
                  <p className="teks-kecil mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    Sebaran energi:
                    <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rimba" />&lt; 300 Hz</span>
                    <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-mint" />300–3.400 Hz</span>
                    <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-lime-600" />&gt; 3.400 Hz</span>
                  </p>
                  <DaftarData items={noiseTampil} pilih={noiseId} onPilih={setNoiseId} judul="Noise" audio={audio} memuat={memuat} />
                </Langkah>
                <Langkah no="03" judul="SNR campuran" info="snr" aksi={<output htmlFor="snr" className="angka text-[22px] font-semibold leading-none text-rimba">{snr} dB</output>}>
                  <input id="snr" type="range" min={0} max={20} step={1} value={snr} onChange={(e) => setSnr(Number(e.target.value))}
                    aria-label="SNR campuran dalam desibel" aria-valuetext={`${snr} desibel`} className="slider-redam w-full"
                    style={{ ['--isi' as string]: `${(snr / 20) * 100}%` }} />
                  <div className="flex justify-between teks-kecil"><span>0 dB · sangat berisik</span><span>20 dB · hampir bersih</span></div>
                </Langkah>
              </>
            ) : (
              <Langkah no="01" judul="Rekaman berisik" aksi={
                <button type="button" onClick={acak} aria-label="Pilih rekaman berisik secara acak" disabled={memuat}
                  className="tombol-garis min-h-[36px] border-rimba/20 px-3 py-1 text-[13px] text-rimba hover:bg-rimba/5">{COBA.acak}</button>
              }>
                <p className="teks-kecil mb-3">Rekaman ini tidak punya versi bersih. Noise diperkirakan dari 10% bagian paling sunyi, jadi angka SNR berupa perkiraan.</p>
                <DaftarData items={noisy} pilih={noisyId} onPilih={setNoisyId} judul="Rekaman berisik" audio={audio} cari memuat={memuat} />
              </Langkah>
            )}

            <Langkah no={mode === 'dataset' ? '04' : '02'} judul="Filter" aksi={
              <Pill kecil label="Cara memilih filter" nilai={cara} onUbah={setCara}
                opsi={[{ nilai: 'otomatis', label: 'Otomatis' }, { nilai: 'manual', label: 'Manual' }]} />
            }>
              {cara === 'otomatis' ? (
                <div>
                  {rekErr && <Pesan>{rekErr}</Pesan>}
                  {!rek && !rekErr && (
                    <div className="grid gap-2" aria-live="polite">
                      <p className="teks-kecil">Menghitung rekomendasi dari spektrum data…</p>
                      <span className="h-36 animate-pulse rounded-xl bg-kertas" />
                    </div>
                  )}
                  {rek && (
                    <>
                      <p className="flex flex-wrap items-center gap-1.5 text-[14px] text-tinta">
                        Rekomendasi <b className="angka font-semibold">{NAMA_JENIS[rek.jenis]} {rek.cutoff_hz.map((c) => c.toLocaleString('id-ID')).join('–')} Hz</b>
                        <Info k="otomatis" />
                      </p>
                      <p className="angka teks-kecil">SNR ideal {fmt(rek.snr_ideal)} dB dari SNR masukan {fmt(rek.snr_masukan)} dB.</p>
                      {!rek.filter_membantu && <p className="mt-2 rounded-xl bg-bara-100 px-3 py-2 text-[13px]">Filter band tidak bisa menaikkan SNR untuk data ini, karena noise bertumpuk dengan suara. Coba FIR respons optimal.</p>}
                      <figure className="mt-3">
                        <figcaption className="teks-kecil mb-1">SNR ideal terhadap cutoff {rek.jenis === 'highpass' ? 'high-pass' : 'low-pass'}. Garis putus-putus = tanpa filter.</figcaption>
                        <KurvaSNR kurva={rek.jenis === 'highpass' ? rek.kurva.highpass : rek.kurva.lowpass} snrIn={rek.snr_masukan}
                          pilih={rek.jenis === 'bandpass' ? undefined : rek.cutoff_hz[0]} />
                      </figure>
                      <p className="mb-2 mt-4 text-[13px] font-medium text-tinta">Filter yang dipakai</p>
                      <Pill kecil penuh label="Pilihan filter otomatis" nilai={pilAuto} onUbah={setPilAuto}
                        opsi={[{ nilai: 'fir_optimal', label: 'FIR optimal' }, { nilai: 'fir', label: 'FIR window' }, { nilai: 'iir', label: 'IIR' }]} />
                      <p className="mt-2 teks-kecil">
                        {pilAuto === 'fir_optimal' ? TOOLTIP.fir_optimal + (mode === 'dataset' ? ' Panjang N dipilih yang terbaik dari 257/513/1025/2049.' : '')
                          : pilAuto === 'fir' ? 'FIR window Blackman pada cutoff rekomendasi, panjang dari lebar transisi.'
                            : 'IIR Butterworth orde 4 pada cutoff rekomendasi, kausal dengan kompensasi delay.'}
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="grid gap-3.5">
                  <Pill kecil penuh label="Keluarga filter" nilai={manual.keluarga} onUbah={(v) => ubahManual({ keluarga: v })}
                    opsi={[{ nilai: 'fir', label: 'FIR' }, { nilai: 'iir', label: 'IIR' }, { nilai: 'fir_optimal', label: 'FIR optimal' }]} />
                  {manual.keluarga === 'fir_optimal' ? (
                    <>
                      <p className="teks-kecil">{TOOLTIP.fir_optimal}</p>
                      <label className="grid gap-1 text-[13px] text-tinta-60">Panjang N
                        <select value={manual.N || 2049} onChange={(e) => ubahManual({ N: Number(e.target.value) })} className="kolom-isian">
                          {[257, 513, 1025, 2049, 4097].map((n) => <option key={n} value={n}>{n.toLocaleString('id-ID')}</option>)}
                        </select>
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="grid gap-1 text-[13px] text-tinta-60">Jenis
                        <select value={manual.jenis} onChange={(e) => ubahJenis(e.target.value as Jenis)} className="kolom-isian">
                          <option value="lowpass">Low-pass</option><option value="highpass">High-pass</option><option value="bandpass">Band-pass</option>
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(manual.cutoff_hz || []).map((c, i) => (
                          <label key={i} className="grid gap-1 text-[13px] text-tinta-60">
                            {manual.jenis === 'bandpass' ? (i === 0 ? 'Cutoff bawah (Hz)' : 'Cutoff atas (Hz)') : 'Cutoff (Hz)'}
                            <input type="number" inputMode="numeric" min={20} max={7900} step={10} value={Number.isFinite(c) ? c : ''}
                              onChange={(e) => setCutoff(i, e.target.value === '' ? NaN : Number(e.target.value))}
                              aria-invalid={!!salahManual} className="kolom-isian angka" />
                          </label>
                        ))}
                      </div>
                      {manual.keluarga === 'fir' ? (
                        <div className="grid grid-cols-2 gap-2">
                          <label className="grid gap-1 text-[13px] text-tinta-60"><span className="flex items-center gap-1">Window <Info k="window" /></span>
                            <select value={manual.window} onChange={(e) => ubahManual({ window: e.target.value as FilterSpec['window'] })} className="kolom-isian">
                              <option value="boxcar">Rectangular</option><option value="hann">Hann</option><option value="hamming">Hamming</option><option value="blackman">Blackman</option>
                            </select>
                          </label>
                          <label className="grid gap-1 text-[13px] text-tinta-60"><span className="flex items-center gap-1">Panjang N <Info k="N" /></span>
                            <input type="number" inputMode="numeric" min={31} max={8001} step={2} placeholder="otomatis" value={manual.N ?? ''}
                              onChange={(e) => ubahManual({ N: e.target.value ? Number(e.target.value) : null })} className="kolom-isian angka" />
                          </label>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="grid gap-1 text-[13px] text-tinta-60">Tipe
                              <select value={manual.tipe} onChange={(e) => ubahManual({ tipe: e.target.value as FilterSpec['tipe'] })} className="kolom-isian">
                                <option value="butter">Butterworth</option><option value="cheby1">Chebyshev I</option><option value="cheby2">Chebyshev II</option><option value="ellip">Elliptic</option>
                              </select>
                            </label>
                            <label className="grid gap-1 text-[13px] text-tinta-60"><span className="flex items-center gap-1">Orde <b className="angka font-semibold text-tinta">{manual.orde}</b> <Info k="orde" /></span>
                              <input type="range" min={2} max={8} step={1} value={manual.orde} onChange={(e) => ubahManual({ orde: Number(e.target.value) })}
                                className="slider-redam" aria-label="Orde IIR" style={{ ['--isi' as string]: `${((manual.orde! - 2) / 6) * 100}%` }} />
                            </label>
                          </div>
                          <div>
                            <p className="mb-1.5 flex items-center gap-1 text-[13px] text-tinta-60">Penerapan <Info k="penerapan" /></p>
                            <Pill kecil penuh label="Cara penerapan IIR" nilai={manual.penerapan!} onUbah={(v) => ubahManual({ penerapan: v })}
                              opsi={[{ nilai: 'kausal', label: 'Kausal' }, { nilai: 'kausal_kompensasi', label: '+ Kompensasi' }, { nilai: 'zero_phase', label: 'Zero-phase' }]} />
                          </div>
                        </>
                      )}
                    </>
                  )}
                  {salahManual && <p role="alert" className="rounded-xl bg-bara-100 px-3 py-2 text-[13px] text-tinta">{salahManual}</p>}
                </div>
              )}

              <button type="button" onClick={jalankan} disabled={!masukan || !spec || sibuk || !!salahManual || !mesinSiap} className="tombol-utama mt-5 w-full">
                {sibuk
                  ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-rimba-900/30 border-t-rimba-900" aria-hidden />{COBA.memproses}</>
                  : <>{COBA.proses}<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 8h9M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></>}
              </button>
              {err && <div className="mt-3"><Pesan>{err}</Pesan></div>}
            </Langkah>
          </div>

          {/* ---------- hasil ---------- */}
          <div className="flex min-w-0 flex-col gap-4" aria-busy={sibuk}>
            <h2 ref={judulHasil} tabIndex={-1} className="sr-only scroll-mt-24">Hasil pemfilteran</h2>
            {!hasil ? (
              <div className="kartu relative grid min-h-[440px] place-items-center overflow-hidden p-8 text-center">
                <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-28 items-end gap-[3px] px-6 opacity-60">
                  {Array.from({ length: 48 }, (_, i) => (
                    <span key={i} className="flex-1 rounded-t-[3px] bg-mint-100" style={{ height: `${(18 + 70 * Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.13))).toFixed(1)}%` }} />
                  ))}
                </div>
                <div className="relative max-w-sm">
                  <p className="label-mono text-rimba-500">Belum diproses</p>
                  <h3 className="mt-3 text-h3 font-semibold text-rimba">{COBA.kosongJudul}</h3>
                  <p className="mt-2 text-[15px] leading-6 text-tinta-60">{COBA.kosongIsi}</p>
                </div>
              </div>
            ) : (
              <div key={hasil.audio.token} className={`flex flex-col gap-4 transition-opacity duration-300 ${sibuk ? 'opacity-50' : ''}`}>
                <div className="kartu animate-naik p-5">
                  <p className="label-mono text-rimba-500">Filter yang dipakai</p>
                  <p className="mt-1.5 text-[17px] font-semibold leading-snug text-tinta">{hasil.filter.deskripsi}</p>
                  <p className="angka teks-kecil mt-1">
                    {hasil.filter.stabil ? 'Stabil' : 'Tidak stabil'} · diproses {fmt(hasil.waktu_proses_ms / 1000)} detik {LOKASI_HITUNG}
                  </p>
                </div>
                <div className="animate-naik [animation-delay:60ms]">
                  <PemutarAB token={hasil.audio.token} tersedia={hasil.audio.tersedia} gelombang={hasil.grafik.gelombang} />
                </div>

                <div className="grid animate-naik grid-cols-2 gap-3 [animation-delay:120ms] md:grid-cols-4">
                  {hasil.mode === 'dataset' ? (
                    <>
                      <div className="col-span-2 row-span-2"><Metrik sorot buruk={(d ?? 0) < 0} label="Perubahan SNR (ΔSNR)" info="delta" nilai={`${fmtTanda(d)} dB`}
                        kecil={`SNR ${fmt(m!.snr_masukan)} dB menjadi ${fmt(m!.snr_a)} dB (SNR-A)`}
                        anak={<BatangSNR masuk={m!.snr_masukan ?? 0} keluar={m!.snr_a ?? 0} />} /></div>
                      <Metrik label="STOI" info="stoi" nilai={fmt(m!.stoi_keluaran, 3)} kecil={`sebelumnya ${fmt(m!.stoi_masukan, 3)}`}
                        buruk={(m!.stoi_keluaran ?? 1) < (m!.stoi_masukan ?? 0) - 0.01} />
                      <Metrik label="SegSNR" info="segsnr" nilai={`${fmt(m!.segsnr_keluaran)} dB`} kecil={`sebelumnya ${fmt(m!.segsnr_masukan)} dB`} />
                      <Metrik label="Distorsi suara" info="distorsi" nilai={`${fmt(m!.distorsi)} dB`} />
                      <Metrik label="SNR-B" info="snrb" nilai={`${fmt(m!.snr_b)} dB`} />
                    </>
                  ) : (
                    <div className="col-span-2"><Metrik sorot buruk={(d ?? 0) < 0} label="Perkiraan perubahan SNR" info="delta" nilai={`${fmtTanda(d)} dB`}
                      kecil={`perkiraan ${fmt(m!.snr_perkiraan_masukan)} dB menjadi ${fmt(m!.snr_perkiraan_keluaran)} dB`} /></div>
                  )}
                  <div className={hasil.mode === 'dataset' ? 'md:col-span-2' : ''}><Metrik label="Koefisien" info="koefisien" nilai={hasil.filter.koefisien.toLocaleString('id-ID')} kecil={`${hasil.filter.perkalian_per_sampel.toLocaleString('id-ID')} perkalian per sampel`} /></div>
                  <div className={hasil.mode === 'dataset' ? 'md:col-span-2' : ''}><Metrik label="Latensi" info="latensi" nilai={hasil.filter.latensi_ms === null ? 'offline' : `${fmt(hasil.filter.latensi_ms)} ms`}
                    kecil={hasil.filter.real_time ? 'bisa real-time' : 'hanya untuk rekaman'} /></div>
                </div>
                {alasanBuruk && <p className="rounded-2xl bg-bara-100 px-4 py-3 text-[14px] leading-6 text-tinta">{alasanBuruk}</p>}

                <section aria-label="Grafik hasil" className="kartu animate-naik p-4 [animation-delay:180ms] sm:p-5">
                  <div className="gulir-tipis -mx-1 mb-5 overflow-x-auto px-1 pb-1">
                    <Pill kecil label="Pilih grafik" nilai={tab} onUbah={setTab} opsi={[
                      { nilai: 'spektrum', label: 'Spektrum' }, { nilai: 'spektrogram', label: 'Spektrogram' },
                      { nilai: 'respons', label: 'Respons filter' }, { nilai: 'fase', label: 'Fase & pole-zero' }, { nilai: 'gelombang', label: 'Gelombang' },
                    ]} />
                  </div>
                  {tab === 'spektrum' && <GrafikSpektrum s={hasil.grafik.spektrum} />}
                  {tab === 'spektrogram' && <Spektrogram sg={hasil.grafik.spektrogram} />}
                  {tab === 'respons' && <GrafikRespons g={hasil.grafik} />}
                  {tab === 'fase' && (
                    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
                      <GrafikDelay r={hasil.grafik.respons} />
                      {hasil.grafik.pole_zero ? <PoleZero pz={hasil.grafik.pole_zero} />
                        : <p className="teks-kecil self-center">Filter FIR tidak punya pole selain di titik nol, jadi selalu stabil. Koefisiennya simetris sehingga delay grupnya datar (fase linier).</p>}
                    </div>
                  )}
                  {tab === 'gelombang' && <Gelombang g={hasil.grafik.gelombang} />}
                </section>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
