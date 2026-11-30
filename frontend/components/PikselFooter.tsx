// Pita piksel di puncak footer: sebuah "spektrogram" suara bicara yang digambar dari kotak-kotak kecil.
// Bagian kiri masih berisik (piksel oranye berserakan), bagian kanan sudah difilter bersih. Murni dekoratif.
function acak(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const C = 72, R = 6, S = 12, BATAS = Math.round(C * 0.46);

export default function PikselFooter() {
  const r = acak(11);
  const sel: JSX.Element[] = [];
  for (let c = 0; c < C; c++) {
    const env = Math.max(0, Math.sin(c * 0.31) + 0.6 * Math.sin(c * 0.13 + 1.1));
    const bersih = c >= BATAS;
    for (let y = 0; y < R; y++) {
      const harmonik = y < 2 ? 1 : y % 2 ? 0.3 : 0.55;
      const suara = env * harmonik * 0.9;
      const noise = !bersih && r() < 0.5 ? 0.3 + 0.4 * r() : 0;
      const v = Math.min(1, suara + noise);
      if (v < 0.14) continue;
      const warna = noise > suara ? '#F07650' : v > 0.7 ? '#D6F53C' : v > 0.38 ? '#5CEB98' : '#2F6B55';
      sel.push(
        <rect key={`${c}-${y}`} x={c * S} y={(R - 1 - y) * S} width={S - 3} height={S - 3} rx="2.2"
          fill={warna} opacity={(0.3 + 0.7 * v).toFixed(2)} />
      );
    }
  }
  return (
    <div aria-hidden className="relative">
      <svg viewBox={`0 0 ${C * S} ${R * S}`} preserveAspectRatio="xMidYMid slice" className="block h-20 w-full sm:h-28">
        {sel}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1240px] justify-between px-4 sm:px-6">
        <span className="label-mono -mb-5 text-[10px] text-white/50">Bernoise</span>
        <span className="label-mono -mb-5 text-[10px] text-white/50">Hasil filter</span>
      </div>
    </div>
  );
}
