import Link from '@/components/Tautan';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import HeroKartu from '@/components/HeroKartu';
import Instrumen from '@/components/Instrumen';
import { BERANDA as B } from '@/lib/teks';

export default function Beranda() {
  return (
    <>
      <div className="bg-kertas p-2 sm:p-3">
        <section className="gelap relative overflow-hidden rounded-[28px] bg-rimba text-white sm:rounded-[36px]">
          {/* grid halus khas kertas grafik */}
          <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
          <Nav gelap />
          <div id="isi" className="relative mx-auto max-w-[1240px] px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-12">
            <p className="label-mono animate-naik text-mint">{B.eyebrow}</p>
            <h1 className="mt-4 text-mega font-semibold">
              <span className="block animate-naik [animation-delay:60ms]">{B.judul[0]}</span>
              <span className="block animate-naik text-white/55 [animation-delay:140ms]">{B.judul[1]}</span>
            </h1>
            <div className="mt-6 grid animate-naik gap-6 [animation-delay:220ms] md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
              <p className="max-w-[54ch] text-lead text-white/75">{B.sub}</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/coba" className="tombol-utama">
                  {B.ctaUtama}
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 8h9M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </Link>
                <Link href="/tentang" className="tombol-garis border-white/25 text-white hover:bg-white/10">{B.ctaKedua}</Link>
              </div>
            </div>
            <div className="mt-8 animate-naik border-t border-white/10 pt-6 [animation-delay:320ms] sm:mt-10">
              <Instrumen />
            </div>
          </div>
        </section>
      </div>

      <main>
        <section aria-labelledby="judul-laporan" className="mx-auto max-w-[1240px] px-4 pt-24 sm:px-6">
          <div className="grid gap-4 md:grid-cols-[1fr_1fr] md:items-end">
            <h2 id="judul-laporan" className="text-h2 font-semibold text-rimba">{B.laporanJudul}</h2>
            <p className="max-w-[52ch] text-[16px] leading-7 text-tinta-60 md:justify-self-end">{B.laporanSub}</p>
          </div>
          <div className="mt-10"><HeroKartu /></div>
        </section>

        <section aria-labelledby="judul-langkah" className="mx-auto max-w-[1240px] px-4 pt-28 sm:px-6">
          <h2 id="judul-langkah" className="max-w-[16ch] text-h2 font-semibold text-rimba">{B.langkahJudul}</h2>
          <ol className="mt-10 grid gap-px overflow-hidden rounded-kartu bg-rimba/10 md:grid-cols-3">
            {B.langkah.map((l, i) => (
              <li key={l.judul} className="bg-kertas p-6 sm:p-8">
                <span className="angka label-mono text-rimba-500">0{i + 1}</span>
                <h3 className="mt-10 text-h3 font-semibold text-tinta">{l.judul}</h3>
                <p className="mt-2 text-[15px] leading-6 text-tinta-60">{l.isi}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="judul-pelajaran" className="mx-auto max-w-[1240px] px-4 pt-28 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="judul-pelajaran" className="text-h2 font-semibold text-rimba">{B.pelajaranJudul}</h2>
              <p className="mt-4 max-w-[40ch] text-[16px] leading-7 text-tinta-60">{B.pelajaranSub}</p>
            </div>
            <div className="grid">
              {B.pelajaran.map((p) => (
                <article key={p.judul} className="grid gap-2 border-t border-rimba/15 py-8 sm:grid-cols-[minmax(0,200px)_1fr] sm:gap-8">
                  <p className="angka text-[clamp(2.25rem,1.8rem+1.6vw,3.25rem)] font-semibold leading-none tracking-[-0.04em] text-rimba">{p.angka}</p>
                  <div>
                    <h3 className="text-h3 font-semibold text-tinta">{p.judul}</h3>
                    <p className="mt-2 max-w-[56ch] text-[15.5px] leading-7 text-tinta-60">{p.isi}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-4 pt-28 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-8 rounded-[28px] bg-lime p-8 sm:p-12 md:flex-row md:items-end">
            <div>
              <h2 className="max-w-[18ch] text-h2 font-semibold text-rimba-900">{B.penutup.judul}</h2>
              <p className="mt-3 max-w-[48ch] text-[16px] leading-7 text-rimba-900/75">{B.penutup.isi}</p>
            </div>
            <Link href="/coba" className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-rimba px-7 font-semibold text-lime transition-transform duration-200 ease-keluar hover:-translate-y-0.5">
              {B.ctaUtama} <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
