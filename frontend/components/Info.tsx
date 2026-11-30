'use client';
import Link from '@/components/Tautan';
import { useEffect, useId, useRef, useState } from 'react';
import { TEORI_TAUTAN, TOOLTIP } from '@/lib/teks';

/**
 * Tooltip penjelasan. Muncul saat hover atau fokus; klik/tap menyematkannya agar tautan "Baca teori" bisa dipakai.
 * Escape atau klik di luar menutupnya.
 */
export default function Info({ k, teks }: { k?: keyof typeof TOOLTIP; teks?: string }) {
  const [hover, setHover] = useState(false);
  const [semat, setSemat] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const isi = teks ?? (k ? TOOLTIP[k] : '');
  const bagian = k ? TEORI_TAUTAN[k] : undefined;
  const buka = hover || semat;

  useEffect(() => {
    if (!buka) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSemat(false); setHover(false); } };
    const luar = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) { setSemat(false); setHover(false); } };
    document.addEventListener('keydown', esc);
    document.addEventListener('pointerdown', luar);
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('pointerdown', luar); };
  }, [buka]);

  return (
    <span ref={ref} className="relative inline-flex align-middle"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button type="button" aria-describedby={buka ? id : undefined} aria-expanded={semat} aria-label="Penjelasan"
        onFocus={() => setHover(true)} onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) setHover(false); }}
        onClick={() => setSemat((v) => !v)}
        className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold transition-colors ${semat ? 'bg-rimba text-lime' : 'bg-kertas-2 text-tinta-60 hover:bg-mint-100 hover:text-rimba'}`}>
        ?
      </button>
      {buka && (
        <span id={id} role="tooltip"
          className="absolute left-1/2 top-7 z-40 w-[min(17rem,80vw)] -translate-x-1/2 rounded-2xl bg-rimba-900 px-3.5 py-3 text-left text-[12.5px] font-normal normal-case leading-5 tracking-normal text-white shadow-[0_18px_40px_-16px_rgba(7,42,31,.6)] animate-muncul">
          {isi}
          {bagian && (
            <Link href={`/teori#${bagian}`} className="mt-2 block font-medium text-lime underline-offset-2 hover:underline">
              Baca teori singkat →
            </Link>
          )}
        </span>
      )}
    </span>
  );
}
