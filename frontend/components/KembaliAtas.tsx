'use client';

export default function KembaliAtas() {
  const naik = () => {
    const kurang = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: kurang ? 'auto' : 'smooth' });
  };
  return (
    <button type="button" onClick={naik}
      className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 px-4 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white">
      Kembali ke atas
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="transition-transform duration-300 ease-keluar group-hover:-translate-y-0.5">
        <path d="M7 12V2M3 6l4-4 4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
