'use client';
import { useState } from 'react';
import Link from '@/components/Tautan';
import Pill from './Pill';

type Kat = 'rendah' | 'tinggi' | 'pita';
type Kel = 'fir' | 'iir';

// Angka dari laporan: rata-rata 20 rekaman validasi, SNR masukan 5 dB.
const HASIL: Record<Kel, Record<Kat, { d: number; stoi: number; koef: number; lat: string }>> = {
  fir: { rendah: { d: 4.59, stoi: 0.938, koef: 2049, lat: '64' }, tinggi: { d: 9.09, stoi: 0.951, koef: 2049, lat: '64' }, pita: { d: 3.98, stoi: 0.912, koef: 2049, lat: '64' } },
  iir: { rendah: { d: 0.8, stoi: 0.938, koef: 5, lat: '0' }, tinggi: { d: 7.78, stoi: 0.951, koef: 5, lat: '0,12' }, pita: { d: 0.87, stoi: 0.883, koef: 10, lat: '0,75' } },
};
const STOI_AWAL: Record<Kat, number> = { rendah: 0.938, tinggi: 0.951, pita: 0.916 };
const NOISE: Record<Kat, { file: string; nama: string; pita: [number, number, number] }> = {
  rendah: { file: '100.wav', nama: 'Noise frekuensi rendah', pita: [96.3, 3.5, 0.2] },
  tinggi: { file: '126.wav', nama: 'Noise frekuensi tinggi', pita: [0.1, 8.7, 91.2] },
  pita: { file: '102.wav', nama: 'Noise di pita suara', pita: [0.5, 99.2, 0.3] },
};
// Bentuk respons magnitudo (ilustrasi skematis dari grafik laporan), x 0–300, y 0 (0 dB) sampai 60.
const KURVA: Record<Kel, Record<Kat, string>> = {
  fir: { rendah: 'M0 52 C14 52 18 6 34 4 L300 4', tinggi: 'M0 4 L130 4 C150 6 160 30 175 44 L230 50 C250 46 270 24 300 18', pita: 'M0 4 L70 4 C80 10 86 42 96 46 L150 48 C160 30 170 8 182 4 L300 4' },
  iir: { rendah: 'M0 4 L300 4', tinggi: 'M0 4 L120 4 C170 8 220 26 300 46', pita: 'M0 4 L60 4 C100 10 140 36 300 58' },
};
const n = (v: number, d = 2) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

export default function HeroKartu() {
  const [kel, setKel] = useState<Kel>('fir');
  const [kat, setKat] = useState<Kat>('tinggi');
  const h = HASIL[kel][kat];
  const nz = NOISE[kat];
  return (
    <div className="relative">
      <div className="mb-8 flex justify-center">
        <Pill label="Jenis filter pada kartu contoh" nilai={kel} onUbah={setKel}
          opsi={[{ nilai: 'fir', label: 'FIR respons optimal' }, { nilai: 'iir', label: 'IIR kausal' }]} />
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.35fr_1fr] md:items-start">
        {/* kiri */}
        <div className="flex flex-col gap-4 md:mt-16">
          <div className="kartu p-4">
            <p className="teks-kecil">Sebaran energi noise</p>
            <p className="mt-1 text-[20px] font-semibold text-rimba">{nz.nama}</p>
            <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-kertas" aria-hidden>
              <span style={{ width: `${nz.pita[0]}%` }} className="bg-rimba" />
              <span style={{ width: `${nz.pita[1]}%` }} className="bg-mint" />
              <span style={{ width: `${nz.pita[2]}%` }} className="bg-lime" />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-1 text-[12px] text-tinta-60">
              <div><dt>&lt; 300 Hz</dt><dd className="font-semibold text-tinta">{n(nz.pita[0], 1)}%</dd></div>
              <div><dt>300–3.400</dt><dd className="font-semibold text-tinta">{n(nz.pita[1], 1)}%</dd></div>
              <div><dt>&gt; 3.400 Hz</dt><dd className="font-semibold text-tinta">{n(nz.pita[2], 1)}%</dd></div>
            </dl>
          </div>
          <div className="kartu flex items-center gap-3 p-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-mint-100 text-[13px] font-semibold text-rimba">wav</span>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-tinta">noise_only/{nz.file}</p>
              <p className="teks-kecil">Dicampur ke suara bersih pada SNR 5 dB</p>
            </div>
          </div>
        </div>

        {/* tengah */}
        <div className="flex flex-col gap-3">
          <Link href="/tentang" className="kartu flex items-center justify-between px-4 py-3 transition-transform duration-200 ease-keluar hover:-translate-y-0.5">
            <span className="text-[15px] font-medium text-tinta">Hasil 20 rekaman validasi <span className="ml-2 whitespace-nowrap rounded-full bg-mint-100 px-2 py-0.5 text-[12px] text-rimba">dari laporan</span></span>
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full border border-rimba/15 text-rimba">↗</span>
          </Link>
          <div className="relative overflow-hidden rounded-kartu bg-mint p-5 text-rimba-900 shadow-kartu">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[13px] font-medium opacity-80">{kel === 'fir' ? 'FIR · frequency sampling' : 'IIR · kompensasi delay'}</p>
                <p className="text-[22px] font-semibold leading-tight">{kel === 'fir' ? 'Respons optimal' : 'Butterworth / Elliptic'}</p>
              </div>
              <p className="text-right text-[13px] font-medium opacity-80">ΔSNR rata-rata</p>
            </div>
            <svg viewBox="0 0 300 64" className="mt-4 h-20 w-full" aria-label="Bentuk respons magnitudo filter (ilustrasi)">
              {[16, 32, 48].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="#0B3B2C" strokeOpacity="0.12" />)}
              <path d={KURVA[kel][kat]} fill="none" stroke="#072A1F" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <p className="mt-2 text-[56px] font-semibold leading-none tracking-tight">+{n(h.d)} dB</p>
            <p className="mt-2 text-[14px] font-medium opacity-80">SNR 5 dB menjadi {n(5 + h.d, 1)} dB</p>
          </div>
          <div className="kartu flex items-center justify-between px-4 py-3">
            <p className="text-[15px] text-tinta"><span className="font-semibold">{h.koef.toLocaleString('id-ID')}</span> koefisien</p>
            <p className="text-[15px] text-tinta">latensi <span className="font-semibold">{h.lat} ms</span></p>
          </div>
        </div>

        {/* kanan */}
        <div className="flex flex-col gap-4 md:mt-16">
          <div className="kartu p-4">
            <p className="teks-kecil">Kejelasan ucapan (STOI, 0–1)</p>
            <div className="mt-2 flex items-end justify-between">
              <div><p className="text-[12px] text-tinta-60">Bernoise</p><p className="text-[22px] font-semibold text-tinta">{n(STOI_AWAL[kat], 3)}</p></div>
              <span aria-hidden className="pb-2 text-tinta-40">→</span>
              <div className="text-right"><p className="text-[12px] text-tinta-60">Hasil filter</p>
                <p className={`text-[22px] font-semibold ${h.stoi < STOI_AWAL[kat] - 0.01 ? 'text-bara' : 'text-rimba'}`}>{n(h.stoi, 3)}</p></div>
            </div>
          </div>
          <div className="kartu p-3">
            <p className="teks-kecil mb-2 px-1">Kategori noise</p>
            <Pill kecil label="Kategori noise pada kartu contoh" nilai={kat} onUbah={setKat}
              opsi={[{ nilai: 'rendah', label: 'Rendah' }, { nilai: 'tinggi', label: 'Tinggi' }, { nilai: 'pita', label: 'Pita suara' }]} />
          </div>
        </div>
      </div>
    </div>
  );
}
