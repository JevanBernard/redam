import Link from '@/components/Tautan';
import { Logo } from './Nav';
import PikselFooter from './PikselFooter';
import KembaliAtas from './KembaliAtas';
import { APP, NAV } from '@/lib/teks';

const SPEK: [string, string][] = [
  ['Data', '300 rekaman nyata'],
  ['Format', '16 kHz, mono, 5 detik'],
  ['Mesin', 'Python: NumPy dan SciPy'],
  ['Lisensi data', 'CC0-1.0'],
];

const tautan = 'tautan inline-block text-white/85 hover:text-white';

export default function Footer() {
  return (
    <footer className="mt-24 bg-kertas p-2 sm:p-3">
      <div className="gelap relative overflow-hidden rounded-[28px] bg-rimba text-white sm:rounded-[36px]">
        <div className="pt-6 sm:pt-8"><PikselFooter /></div>

        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="grid gap-10 pb-12 pt-14 md:grid-cols-[1.35fr_0.8fr_1.05fr_1.1fr] md:gap-8">
            <div>
              <Logo gelap />
              <p className="mt-6 max-w-[22ch] text-[clamp(1.5rem,1.2rem+1.2vw,2.125rem)] font-semibold leading-[1.1] tracking-[-0.025em]">
                Saring noise, lihat filternya bekerja.
              </p>
              <Link href="/coba" className="tombol-utama mt-7">
                Coba filter
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 8h9M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:contents">
            <nav aria-label="Halaman">
              <p className="label-mono text-white/55">Jelajahi</p>
              <ul className="mt-4 grid gap-2.5 text-[15px]">
                <li><Link className={tautan} href="/">Beranda</Link></li>
                {NAV.map((t) => <li key={t.href}><Link className={tautan} href={t.href}>{t.label}</Link></li>)}
              </ul>
            </nav>

            <div>
              <p className="label-mono text-white/55">Sumber</p>
              <ul className="mt-4 grid gap-2.5 text-[15px]">
                <li><a className={tautan} href={APP.repo}>Kode sumber di GitHub <span aria-hidden>↗</span></a></li>
                <li><a className={tautan} href={APP.dataset}>Speech Noise Dataset <span aria-hidden>↗</span></a></li>
              </ul>
              <p className="mt-4 max-w-[30ch] text-[13px] leading-5 text-white/60">
                Dataset oleh abdullahhaydarkadolu di Kaggle, dilepas sebagai domain publik.
              </p>
            </div>
            </div>

            <div>
              <p className="label-mono text-white/55">Spesifikasi</p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-[15px] md:grid-cols-1 md:gap-y-3.5">
                {SPEK.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[12px] text-white/55">{k}</dt>
                    <dd className="angka mt-0.5 leading-5 text-white/90">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-white/10 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[60ch] text-[13px] leading-5 text-white/65">
              © 2026 Redam. Tugas kelompok Pemrosesan Sinyal Digital, Program Studi Informatika, Universitas Udayana.
            </p>
            <KembaliAtas />
          </div>
        </div>

        {/* kata besar yang terpotong di dasar kartu, memudar ke warna latar */}
        <div aria-hidden className="pointer-events-none -mb-[0.14em] mt-2 select-none overflow-hidden text-center text-[clamp(4rem,29vw,25rem)] font-semibold leading-[0.8] tracking-[-0.065em]">
          <span className="bg-gradient-to-b from-rimba-500/80 to-rimba bg-clip-text text-transparent">Redam</span>
        </div>
      </div>
    </footer>
  );
}
