'use client';
import Link from '@/components/Tautan';
import { usePathname } from 'next/navigation';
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
      <span className={`text-[19px] font-semibold tracking-[-0.02em] ${gelap ? 'text-white' : 'text-rimba'}`}>Redam</span>
    </Link>
  );
}

export default function Nav({ gelap = false }: { gelap?: boolean }) {
  const path = usePathname();
  return (
    <header className={gelap ? 'gelap' : 'border-b border-rimba/10'}>
      <nav aria-label="Utama" className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6">
        <Logo gelap={gelap} />
        <ul className="flex items-center gap-0.5 sm:gap-2">
          {NAV.map((t) => {
            const aktif = samaRute(path, t.href);
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={aktif ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-full px-3 text-[14px] font-medium transition-colors sm:px-4 sm:text-[15px] ${
                    gelap
                      ? aktif ? 'bg-white/10 text-white' : 'text-white/75 hover:text-white'
                      : aktif ? 'bg-rimba text-white' : 'text-tinta-60 hover:bg-rimba/5 hover:text-tinta'
                  }`}>
                  <span className="sm:hidden">{t.pendek}</span><span className="hidden sm:inline">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
