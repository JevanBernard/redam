'use client';
import Link from '@/components/Tautan';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { NAV } from '@/lib/teks';
import { samaRute } from '@/lib/rute';

export function Logo({ gelap }: { gelap?: boolean }) {
  // Logo: 4×4 piksel spektrogram, baris atas "teredam"
  const nyala = gelap ? ['#5CEB98', '#D6F53C'] : ['#0B3B2C', '#2F6B55'];
  const pola = [[1, 1, 0, 1], [1, 1, 1, 1], [0, 1, 1, 0], [0, 0, 1, 0]];
  return (
    <Link href="/" className="group flex items-center gap-2.5 rounded-lg" aria-label="Redam, ke halaman depan">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden className="transition-transform duration-300 ease-keluar group-hover:-rotate-6">
        {pola.flatMap((baris, r) => baris.map((on, c) => (
          <rect key={`${r}${c}`} x={c * 6} y={18 - r * 6} width="5" height="5" rx="1.2"
            fill={on ? nyala[(r + c) % 2] : gelap ? 'rgba(255,255,255,.12)' : 'rgba(11,59,44,.12)'} />
        )))}
      </svg>
      <span className={`text-[19px] font-semibold tracking-[-0.02em] transition-colors duration-300 ${gelap ? 'text-white' : 'text-rimba'}`}>Redam</span>
    </Link>
  );
}

/**
 * Navbar yang selalu terlihat (position: fixed).
 *  - Di puncak halaman: rata dan transparan, warna mengikuti latar halaman (`gelap` untuk hero hijau).
 *  - Setelah di-scroll: menjadi pil melayang berwarna gelap dengan blur tipis, kontras di atas latar terang maupun gelap.
 *  - Garis lime tipis di dasar pil menunjukkan seberapa jauh halaman sudah dibaca.
 * Hanya properti murah (warna, bayangan, transform) yang bertransisi; scroll dibaca lewat rAF + listener pasif.
 */
export default function Nav({ gelap = false }: { gelap?: boolean }) {
  const path = usePathname();
  const [turun, setTurun] = useState(false);
  const garis = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const baca = () => {
      raf = 0;
      const y = window.scrollY;
      setTurun(y > 12);                                           // React mengabaikan nilai yang sama
      const maks = document.documentElement.scrollHeight - window.innerHeight;
      if (garis.current) garis.current.style.transform = `scaleX(${maks > 0 ? Math.min(1, y / maks) : 0})`;
    };
    const tik = () => { if (!raf) raf = requestAnimationFrame(baca); };
    baca();
    window.addEventListener('scroll', tik, { passive: true });
    window.addEventListener('resize', tik);
    return () => { window.removeEventListener('scroll', tik); window.removeEventListener('resize', tik); cancelAnimationFrame(raf); };
  }, [path]);

  const gelapNow = gelap || turun;
  // tautan "Coba filter" selalu di ujung kanan sebagai ajakan utama
  const urut = [...NAV.filter((t) => t.href !== '/coba'), ...NAV.filter((t) => t.href === '/coba')];

  return (
    <>
      <div aria-hidden className="h-[72px] sm:h-[80px]" />        {/* pengganti ruang header yang kini melayang */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-2 pt-2 sm:px-3 sm:pt-3">
        <nav aria-label="Utama"
          className={`pointer-events-auto relative mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-2 rounded-full px-3 ring-1 transition-[background-color,box-shadow] duration-300 ease-keluar sm:px-5 ${
            gelapNow ? 'gelap' : ''} ${
            turun
              ? 'bg-rimba-950/90 shadow-[0_18px_40px_-18px_rgba(5,31,23,.75)] ring-white/10 backdrop-blur-md'
              : 'bg-transparent ring-transparent'}`}>
          <Logo gelap={gelapNow} />
          <ul className="flex items-center gap-0.5 sm:gap-1.5">
            {urut.map((t) => {
              const aktif = samaRute(path, t.href);
              const cta = t.href === '/coba';
              const kelas = cta
                ? `bg-lime text-rimba-900 hover:bg-lime-600 ${aktif ? 'ring-2 ring-white/50' : ''} font-semibold`
                : gelapNow
                  ? aktif ? 'bg-white/10 text-white' : 'text-white/75 hover:text-white'
                  : aktif ? 'bg-rimba/10 text-rimba' : 'text-tinta-60 hover:bg-rimba/5 hover:text-tinta';
              return (
                <li key={t.href}>
                  <Link href={t.href} aria-current={aktif ? 'page' : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-full px-2.5 text-[14px] font-medium transition-colors sm:px-4 sm:text-[15px] ${cta ? 'min-h-[40px]' : ''} ${kelas}`}>
                    <span className="sm:hidden">{t.pendek}</span><span className="hidden sm:inline">{t.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <span ref={garis} aria-hidden style={{ transform: 'scaleX(0)' }}
            className={`pointer-events-none absolute inset-x-6 bottom-0 h-[2px] origin-left rounded-full bg-lime transition-opacity duration-300 ${turun ? 'opacity-100' : 'opacity-0'}`} />
        </nav>
      </header>
    </>
  );
}
