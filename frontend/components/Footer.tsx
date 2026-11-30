import Link from '@/components/Tautan';
import { Logo } from './Nav';
import { APP, NAV } from '@/lib/teks';

export default function Footer() {
  return (
    <footer className="gelap mt-24 bg-rimba text-white">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 pb-10 pt-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo gelap />
          <p className="mt-4 max-w-[40ch] text-[15px] leading-6 text-white/70">
            Dibuat dari tugas kelompok Pemrosesan Sinyal Digital, Program Studi Informatika, Universitas Udayana.
          </p>
        </div>
        <nav aria-label="Tautan bawah">
          <p className="label-mono text-white/50">Halaman</p>
          <ul className="mt-3 grid gap-2 text-[15px]">
            <li><Link className="tautan text-white/85 hover:text-white" href="/">Beranda</Link></li>
            {NAV.map((t) => <li key={t.href}><Link className="tautan text-white/85 hover:text-white" href={t.href}>{t.label}</Link></li>)}
          </ul>
        </nav>
        <div>
          <p className="label-mono text-white/50">Sumber</p>
          <ul className="mt-3 grid gap-2 text-[15px]">
            <li><a className="tautan text-white/85 hover:text-white" href={APP.dataset}>Speech Noise Dataset (CC0-1.0) ↗</a></li>
            <li><a className="tautan text-white/85 hover:text-white" href={APP.repo}>Kode sumber di GitHub ↗</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1240px] px-4 py-5 text-[13px] text-white/55 sm:px-6">
          Data: Speech Noise Dataset oleh abdullahhaydarkadolu (Kaggle), domain publik. Fungsi DSP sama dengan notebook laporan.
        </p>
      </div>
    </footer>
  );
}
