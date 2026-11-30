'use client';
import { useEffect, useMemo, useRef } from 'react';
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine, Area, AreaChart,
} from 'recharts';
import type { ProsesRes } from '@/lib/api';

const WARNA = { bernoise: '#B2441F', hasil: '#0B3B2C', bersih: '#3FC57B', noise: '#B2441F', respons: '#0B3B2C', delay: '#2F6B55' };
const TOOLTIP_GAYA = { contentStyle: { borderRadius: 14, border: '1px solid rgba(11,59,44,.12)', boxShadow: '0 12px 30px -16px rgba(7,42,31,.35)', fontSize: 13 }, labelStyle: { color: '#10231B', fontWeight: 600 } };
const TICK_F = [20, 50, 100, 200, 500, 1000, 2000, 5000, 8000];
const labelF = (f: number) => (f >= 1000 ? `${f / 1000}k` : String(f));
const sumbu = { stroke: '#4A5D54', fontSize: 12 };

function Kerangka({ judul, catatan, children }: { judul: string; catatan?: string; children: React.ReactNode }) {
  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="judul-kartu">{judul}</span>
        {catatan && <span className="teks-kecil">{catatan}</span>}
      </figcaption>
      {children}
    </figure>
  );
}

export function GrafikSpektrum({ s }: { s: ProsesRes['grafik']['spektrum'] }) {
  const data = useMemo(() => s.f.map((f, i) => ({
    f, bernoise: s.bernoise[i], hasil: s.hasil[i], ...(s.bersih ? { bersih: s.bersih[i] } : {}),
  })).filter((d) => d.f >= 20), [s]);
  return (
    <Kerangka judul="Spektrum daya sebelum dan sesudah" catatan="Metode Welch, sumbu frekuensi logaritmik">
      <div className="h-72">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#E7E6D9" />
            <XAxis dataKey="f" type="number" scale="log" domain={[20, 8000]} ticks={TICK_F} tickFormatter={labelF} {...sumbu} unit=" Hz" />
            <YAxis {...sumbu} unit=" dB" width={62} domain={['auto', 'auto']} />
            <Tooltip {...TOOLTIP_GAYA} formatter={(v: number) => `${v.toFixed(1)} dB`} labelFormatter={(f: number) => `${Math.round(f)} Hz`} />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            {s.bersih && <Line dataKey="bersih" name="Suara bersih" stroke={WARNA.bersih} dot={false} strokeWidth={1.5} isAnimationActive={false} />}
            <Line dataKey="bernoise" name="Bernoise" stroke={WARNA.bernoise} dot={false} strokeWidth={1.5} isAnimationActive={false} />
            <Line dataKey="hasil" name="Hasil filter" stroke={WARNA.hasil} dot={false} strokeWidth={2} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Kerangka>
  );
}

export function GrafikRespons({ g }: { g: ProsesRes['grafik'] }) {
  const data = useMemo(() => {
    const s = g.spektrum;
    const puncak = Math.max(...(s.bersih || s.bernoise));
    const interp = (arr: number[] | undefined, f: number) => {
      if (!arr) return undefined;
      let i = s.f.findIndex((x) => x >= f);
      if (i <= 0) i = 1;
      return arr[i] - puncak;
    };
    return g.respons.f.map((f, i) => ({
      f, respons: g.respons.db[i], suara: interp(s.bersih, f), noise: interp(s.noise, f),
    }));
  }, [g]);
  return (
    <Kerangka judul="Respons magnitudo filter" catatan="0 dB = diloloskan penuh; spektrum suara dan noise dinormalisasi ke puncak suara">
      <div className="h-72">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#E7E6D9" />
            <XAxis dataKey="f" type="number" scale="log" domain={[20, 8000]} ticks={TICK_F} tickFormatter={labelF} {...sumbu} unit=" Hz" />
            <YAxis {...sumbu} unit=" dB" width={62} domain={[-100, 5]} allowDataOverflow />
            <Tooltip {...TOOLTIP_GAYA} formatter={(v: number) => `${v.toFixed(1)} dB`} labelFormatter={(f: number) => `${Math.round(f)} Hz`} />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            {g.spektrum.bersih && <Line dataKey="suara" name="Spektrum suara" stroke={WARNA.bersih} dot={false} strokeWidth={1} strokeOpacity={0.8} isAnimationActive={false} />}
            {g.spektrum.noise && <Line dataKey="noise" name="Spektrum noise" stroke={WARNA.bernoise} dot={false} strokeWidth={1} strokeOpacity={0.7} isAnimationActive={false} />}
            <Line dataKey="respons" name="Respons filter" stroke={WARNA.respons} dot={false} strokeWidth={2.5} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Kerangka>
  );
}

export function GrafikDelay({ r }: { r: ProsesRes['grafik']['respons'] }) {
  const data = useMemo(() => r.f.map((f, i) => ({ f, delay: r.delay_ms[i] })), [r]);
  return (
    <Kerangka judul="Delay grup" catatan="Garis datar = fase linier, bentuk gelombang terjaga">
      <div className="h-56">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#E7E6D9" />
            <XAxis dataKey="f" type="number" scale="log" domain={[20, 8000]} ticks={TICK_F} tickFormatter={labelF} {...sumbu} unit=" Hz" />
            <YAxis {...sumbu} unit=" ms" width={62} />
            <Tooltip {...TOOLTIP_GAYA} formatter={(v: number) => `${v.toFixed(2)} ms`} labelFormatter={(f: number) => `${Math.round(f)} Hz`} />
            <Line dataKey="delay" name="Delay grup" stroke={WARNA.delay} dot={false} strokeWidth={2} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Kerangka>
  );
}

export function PoleZero({ pz }: { pz: NonNullable<ProsesRes['grafik']['pole_zero']> }) {
  const S = 120, sk = (v: number) => S + v * 90;
  return (
    <Kerangka judul="Diagram pole-zero" catatan={`|pole| maksimum ${pz.pole_maks.toFixed(4)}: ${pz.pole_maks < 1 ? 'stabil' : 'tidak stabil'}`}>
      <svg viewBox="0 0 240 240" className="mx-auto h-60 w-60" role="img" aria-label="Diagram pole-zero filter IIR">
        <line x1="10" x2="230" y1={S} y2={S} stroke="#D3D9CF" />
        <line y1="10" y2="230" x1={S} x2={S} stroke="#D3D9CF" />
        <circle cx={S} cy={S} r="90" fill="none" stroke="#7D8C84" strokeDasharray="4 4" />
        {pz.zeros.map(([re, im], i) => <circle key={`z${i}`} cx={sk(re)} cy={sk(-im)} r="5" fill="none" stroke="#0B3B2C" strokeWidth="1.8" />)}
        {pz.poles.map(([re, im], i) => (
          <g key={`p${i}`} stroke="#B2441F" strokeWidth="2">
            <line x1={sk(re) - 5} x2={sk(re) + 5} y1={sk(-im) - 5} y2={sk(-im) + 5} />
            <line x1={sk(re) - 5} x2={sk(re) + 5} y1={sk(-im) + 5} y2={sk(-im) - 5} />
          </g>
        ))}
      </svg>
      <p className="teks-kecil text-center">○ zero &nbsp; × pole &nbsp; garis putus-putus = lingkaran satuan</p>
    </Kerangka>
  );
}

// Peta warna hijau Redam: gelap → rimba → mint → lime
const STOP: [number, number, number][] = [[7, 42, 31], [20, 81, 61], [92, 235, 152], [214, 245, 60]];
function warna(v: number): [number, number, number] {
  const t = (v / 255) * (STOP.length - 1);
  const i = Math.min(Math.floor(t), STOP.length - 2), u = t - i;
  return [0, 1, 2].map((k) => Math.round(STOP[i][k] + (STOP[i + 1][k] - STOP[i][k]) * u)) as [number, number, number];
}

function Kanvas({ b64, nf, nt, label }: { b64: string; nf: number; nt: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const raw = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const ctx = c.getContext('2d'); if (!ctx) return;
    const img = ctx.createImageData(nt, nf);
    for (let fi = 0; fi < nf; fi++) {
      for (let ti = 0; ti < nt; ti++) {
        const [r, g, b] = warna(raw[fi * nt + ti]);
        const p = ((nf - 1 - fi) * nt + ti) * 4;
        img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [b64, nf, nt]);
  return <canvas ref={ref} width={nt} height={nf} aria-label={label} role="img" className="h-40 w-full rounded-lg [image-rendering:pixelated]" />;
}

export function Spektrogram({ sg }: { sg: ProsesRes['grafik']['spektrogram'] }) {
  return (
    <Kerangka judul="Spektrogram" catatan={`0–${sg.fmax / 1000} kHz (bawah ke atas), 0–${sg.durasi_s.toLocaleString('id-ID')} detik, skala ${sg.vmin_db} sampai ${sg.vmax_db} dB`}>
      <div className="grid gap-3">
        <div><p className="teks-kecil mb-1">Bernoise</p><Kanvas b64={sg.bernoise} nf={sg.n_f} nt={sg.n_t} label="Spektrogram sinyal bernoise" /></div>
        <div><p className="teks-kecil mb-1">Hasil filter</p><Kanvas b64={sg.hasil} nf={sg.n_f} nt={sg.n_t} label="Spektrogram hasil filter" /></div>
        <div className="flex items-center gap-2 teks-kecil">
          <span>lemah</span>
          <span className="h-2 w-40 rounded-full" style={{ background: 'linear-gradient(90deg,#072A1F,#14513D,#5CEB98,#D6F53C)' }} />
          <span>kuat</span>
        </div>
      </div>
    </Kerangka>
  );
}

export function Gelombang({ g }: { g: ProsesRes['grafik']['gelombang'] }) {
  const data = useMemo(() => g.bernoise.max.map((_, i) => ({
    i, bn: [g.bernoise.min[i], g.bernoise.max[i]], hs: [g.hasil.min[i], g.hasil.max[i]],
  })), [g]);
  return (
    <Kerangka judul="Bentuk gelombang" catatan="Amplop minimum–maksimum, skala sama">
      <div className="grid gap-2">
        {[['bn', 'Bernoise', WARNA.bernoise], ['hs', 'Hasil filter', WARNA.hasil]].map(([k, nama, c]) => (
          <div key={k} className="h-28">
            <p className="teks-kecil">{nama}</p>
            <ResponsiveContainer>
              <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                <YAxis hide domain={[-1, 1]} />
                <XAxis dataKey="i" hide />
                <ReferenceLine y={0} stroke="#D3D9CF" />
                <Area dataKey={k} stroke={c} fill={c} fillOpacity={0.5} strokeWidth={0.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>
    </Kerangka>
  );
}

export function KurvaSNR({ kurva, snrIn, pilih }: { kurva: { f: number; snr: number }[]; snrIn: number; pilih?: number }) {
  return (
    <div className="h-36" role="img" aria-label={`Kurva SNR ideal terhadap frekuensi cutoff. Tanpa filter ${snrIn.toFixed(1)} dB${pilih ? `, cutoff terpilih ${pilih} Hz` : ''}.`}>
      <ResponsiveContainer>
        <LineChart data={kurva} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#E7E6D9" />
          <XAxis dataKey="f" type="number" domain={['dataMin', 'dataMax']} {...sumbu} fontSize={11} tickFormatter={labelF} />
          <YAxis {...sumbu} fontSize={11} width={44} domain={['auto', 'auto']} />
          <Tooltip {...TOOLTIP_GAYA} formatter={(v: number) => `${v.toFixed(2)} dB`} labelFormatter={(f: number) => `cutoff ${f} Hz`} />
          <ReferenceLine y={snrIn} stroke="#B2441F" strokeDasharray="4 4" />
          {pilih && <ReferenceLine x={pilih} stroke="#0B3B2C" strokeOpacity={0.5} />}
          <Line dataKey="snr" stroke="#0B3B2C" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
