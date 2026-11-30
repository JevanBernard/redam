'use client';
import { useRef } from 'react';

type Opsi<T extends string> = { nilai: T; label: string };

/** Toggle pil: radiogroup dengan roving tabindex (panah kiri/kanan, Home/End) dan sorotan yang meluncur. */
export default function Pill<T extends string>({ opsi, nilai, onUbah, gelap, label, kecil, penuh }: {
  opsi: Opsi<T>[]; nilai: T; onUbah: (v: T) => void; gelap?: boolean; label: string; kecil?: boolean; penuh?: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = Math.max(0, opsi.findIndex((o) => o.nilai === nilai));

  const tekan = (e: React.KeyboardEvent, i: number) => {
    const maju = ['ArrowRight', 'ArrowDown'].includes(e.key);
    const mundur = ['ArrowLeft', 'ArrowUp'].includes(e.key);
    let j = -1;
    if (maju) j = (i + 1) % opsi.length;
    else if (mundur) j = (i - 1 + opsi.length) % opsi.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = opsi.length - 1;
    if (j < 0) return;
    e.preventDefault();
    onUbah(opsi[j].nilai);
    refs.current[j]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label}
      className={`pil relative ${penuh ? 'flex w-full' : 'inline-flex max-w-full'} rounded-full p-1 ${gelap ? 'border border-white/15 bg-white/[0.06]' : 'bg-kertas-2'}`}>
      {opsi.map((o, i) => {
        const aktif = i === idx;
        return (
          <button key={o.nilai} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={aktif}
            tabIndex={aktif ? 0 : -1} onClick={() => onUbah(o.nilai)} onKeyDown={(e) => tekan(e, i)}
            className={`relative whitespace-nowrap rounded-full ${penuh ? 'flex-1' : ''} ${kecil ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2 text-[14px]'} font-medium transition-[color,background-color,box-shadow] duration-200 ease-keluar ${
              aktif
                ? gelap ? 'bg-white text-rimba' : 'bg-white text-rimba shadow-[0_1px_2px_rgba(7,42,31,.12)]'
                : gelap ? 'text-white/70 hover:text-white' : 'text-tinta-60 hover:text-tinta'
            }`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
