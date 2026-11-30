import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Link from '@/components/Tautan';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Teori singkat', description: 'FIR, IIR, window, fase, delay grup, dan cara membaca SNR serta STOI.' };

const BAGIAN = [
  {
    id: 'spektrum', judul: 'Melihat suara di domain frekuensi',
    isi: [
      'FFT mengubah sinyal dari deret sampel menjadi daftar frekuensi beserta besarnya. Dari situ terlihat di mana energi suara dan energi noise berada.',
      'Suara pria dewasa punya frekuensi dasar sekitar 85–180 Hz. Pada rekaman contoh di laporan, 89,4% energi suara ada di 80–300 Hz, sehingga pita telepon 300–3.400 Hz justru membuang sebagian besar suara.',
      'Spektrogram adalah FFT yang dihitung per potongan pendek (di Redam 32 ms) lalu disusun menurut waktu. Sumbu datar = waktu, sumbu tegak = frekuensi, warna = energi.',
    ],
    rumus: 'X[k] = Σ x[n] · e^(−j2πkn/N),   f_k = k · fs / N',
  },
  {
    id: 'fir', judul: 'Filter FIR dan metode window',
    isi: [
      'FIR menghitung keluaran sebagai jumlah berbobot dari N sampel masukan terakhir. Tanpa umpan balik, FIR selalu stabil. Jika koefisiennya simetris, semua frekuensi tertunda sama lama (fase linier), jadi bentuk gelombang terjaga.',
      'Metode window memotong respons impuls ideal lalu mengalikannya dengan window. Rectangular: transisi ±0,9·fs/N, redaman ±21 dB. Hann: ±3,1·fs/N, ±44 dB. Hamming: ±3,3·fs/N, ±53 dB. Blackman: ±5,5·fs/N, ±74 dB.',
      'Cutoff rendah butuh transisi sempit, sehingga FIR bisa membutuhkan ribuan koefisien dan latensi puluhan milidetik.',
    ],
    rumus: 'y[n] = Σ h[k] · x[n − k],   N ≈ 3,3 · fs / Δf (Hamming)',
  },
  {
    id: 'optimal', judul: 'FIR respons optimal',
    isi: [
      'Low-pass, high-pass, dan band-pass hanya punya dua pilihan: loloskan atau buang. FIR respons optimal memberi penguatan berbeda di tiap frekuensi sesuai perbandingan daya suara dan noise di frekuensi itu.',
      'Respons ini dirancang dengan metode frequency sampling dan koefisiennya tetap. Bentuknya mengikuti prinsip Wiener, tetapi dihitung sekali saja, tidak diperbarui setiap saat seperti metode adaptif.',
    ],
    rumus: '|H(f)| = Ps(f) / (Ps(f) + Pn(f))',
  },
  {
    id: 'iir', judul: 'Filter IIR',
    isi: [
      'IIR memakai umpan balik dari keluaran sebelumnya, sehingga transisi yang curam cukup dicapai dengan belasan koefisien. Filter stabil jika semua pole berada di dalam lingkaran satuan.',
      'Butterworth paling rata di pita lolos. Chebyshev I beriak di pita lolos, Chebyshev II beriak di pita henti, dan Elliptic beriak di keduanya tetapi transisinya paling curam. Semua dirancang dari prototipe analog lewat transformasi bilinear dan disimpan sebagai second-order sections.',
    ],
    rumus: 'H(z) = Σ b_k z^(−k) / (1 + Σ a_k z^(−k))',
  },
  {
    id: 'fase', judul: 'Fase dan delay grup',
    isi: [
      'Delay grup adalah lamanya tiap frekuensi tertunda oleh filter. FIR simetris punya delay grup datar sebesar (N − 1)/2 sampel. IIR punya delay yang berbeda-beda, paling tajam di sekitar cutoff.',
      'Di laporan, IIR kausal tanpa kompensasi membuat SNR turun sampai −8,70 dB walaupun noise-nya teredam. Menggeser keluaran sebesar delay rata-rata memperbaiki sebagian besar masalah ini. Zero-phase menjalankan filter maju lalu mundur sehingga pergeseran fase hilang, tetapi hanya bisa untuk rekaman.',
    ],
    rumus: 'τ_g(ω) = −dθ(ω) / dω',
  },
  {
    id: 'metrik', judul: 'Cara membaca angka',
    isi: [
      'SNR membandingkan daya suara bersih dengan daya selisih hasil filter terhadap suara bersih. Semua kesalahan dihitung: noise yang tersisa, suara yang ikut terbuang, dan pergeseran fase.',
      'SegSNR adalah rata-rata SNR per potongan 32 ms, jadi bagian lirih ikut dinilai. STOI (0–1) memperkirakan kejelasan ucapan dari kemiripan selubung energi di 15 pita sepertiga oktaf.',
      'Baca SNR bersama STOI. Low-pass 700 Hz pada noise di pita suara menaikkan SNR, tetapi STOI turun karena konsonan ikut hilang.',
    ],
    rumus: 'SNR = 10 · log10( Σ x² / Σ (y − x)² )',
  },
];

export default function Teori() {
  return (
    <>
      <Nav />
      <main id="isi" className="mx-auto grid max-w-[1240px] gap-10 px-4 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="label-mono text-rimba-500">Panduan</p>
          <h1 className="mt-3 text-h1 font-semibold text-rimba">Teori singkat</h1>
          <nav aria-label="Daftar isi" className="mt-6">
            <ol className="grid gap-0.5">
              {BAGIAN.map((b, i) => (
                <li key={b.id}>
                  <a href={`#${b.id}`} className="flex min-h-[40px] items-center gap-3 rounded-xl px-2 text-[14.5px] text-tinta-60 transition-colors hover:bg-white hover:text-tinta">
                    <span className="angka label-mono text-rimba-500">0{i + 1}</span>{b.judul}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
        <div className="grid">
          {BAGIAN.map((b, i) => (
            <section key={b.id} id={b.id} aria-labelledby={`h-${b.id}`} className="scroll-mt-28 border-t border-rimba/15 py-10 first:border-t-0 first:pt-0 lg:first:pt-2">
              <p className="angka label-mono text-rimba-500">0{i + 1}</p>
              <h2 id={`h-${b.id}`} className="mt-2 text-[clamp(1.5rem,1.2rem+1.2vw,2.125rem)] font-semibold leading-tight tracking-[-0.025em] text-tinta">{b.judul}</h2>
              <div className="mt-4 grid max-w-[66ch] gap-3 text-[16px] leading-7 text-tinta-60">
                {b.isi.map((p, k) => <p key={k}>{p}</p>)}
              </div>
              <p className="angka mt-6 inline-block max-w-full overflow-x-auto rounded-2xl bg-rimba px-5 py-3 font-medium text-lime">{b.rumus}</p>
            </section>
          ))}
          <Link href="/coba" className="tombol-utama mt-4 w-fit">Coba sendiri</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
