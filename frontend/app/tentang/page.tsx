import type { Metadata } from 'next';
import Link from '@/components/Tautan';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { APP, TIM } from '@/lib/teks';

export const metadata: Metadata = { title: 'Tentang', description: 'Tujuan proyek Redam, tim, teknologi, dan atribusi Speech Noise Dataset.' };

const HASIL = [
  ['Noise frekuensi rendah', '+4,59 dB', '0,938 → 0,938'],
  ['Noise frekuensi tinggi', '+9,09 dB', '0,951 → 0,951'],
  ['Noise di pita suara', '+3,98 dB', '0,916 → 0,912'],
];

const STACK = [
  ['Antarmuka', 'Next.js, React, TypeScript, Tailwind CSS, Recharts; spektrogram digambar di canvas. Situs statis di Hugging Face Spaces.'],
  ['Mesin', 'Python dengan NumPy dan SciPy dijalankan langsung di browser lewat Pyodide (WebAssembly), jadi tidak ada server yang perlu dinyalakan dan tidak ada data yang dikirim keluar.'],
  ['DSP', 'Fungsi dari notebook laporan tanpa mengubah rumus. Kode yang sama juga menjadi backend FastAPI; hasilnya diuji identik dengan notebook (selisih SNR ≤ 0,05 dB) dan identik antara Python native dan Pyodide.'],
];

export default function Tentang() {
  return (
    <>
      <Nav />
      <main id="isi" className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-6 sm:pt-16">
        <p className="label-mono text-rimba-500">Tentang proyek</p>
        <h1 className="mt-3 max-w-[18ch] text-h1 font-semibold text-rimba">Seberapa jauh filter tetap bisa meredam noise?</h1>
        <p className="mt-5 max-w-[64ch] text-lead text-tinta-60">
          Redam dikembangkan dari tugas kelompok mata kuliah Pemrosesan Sinyal Digital, Program Studi Informatika, Universitas Udayana.
          Tugas itu menguji filter digital FIR dan IIR berkoefisien tetap pada tiga jenis noise nyata, dan mencari batasnya.
          Web app ini membuat percobaan itu bisa diulang siapa saja: untuk presentasi, untuk belajar, dan sebagai portofolio.
        </p>

        <section aria-labelledby="h-hasil" className="mt-16 grid gap-8 border-t border-rimba/15 pt-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="h-hasil" className="text-h3 font-semibold text-tinta">Hasil utama di laporan</h2>
            <p className="mt-2 max-w-[40ch] teks-kecil">FIR respons optimal, rata-rata 20 rekaman suara yang tidak dipakai saat perancangan, SNR masukan 5 dB.</p>
          </div>
          <div className="kartu overflow-x-auto p-2">
            <table className="w-full min-w-[420px] text-left text-[15px]">
              <caption className="sr-only">Hasil FIR respons optimal per jenis noise</caption>
              <thead className="text-[13px] text-tinta-60"><tr><th scope="col" className="px-4 py-3 font-medium">Noise</th><th scope="col" className="px-4 font-medium">ΔSNR</th><th scope="col" className="px-4 font-medium">STOI sebelum → sesudah</th></tr></thead>
              <tbody>
                {HASIL.map(([a, b, c]) => (
                  <tr key={a} className="border-t border-rimba/10">
                    <th scope="row" className="px-4 py-3.5 font-medium">{a}</th>
                    <td className="angka px-4 text-[18px] font-semibold text-rimba">{b}</td>
                    <td className="angka px-4 text-tinta-60">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="h-tim" className="mt-16 grid gap-8 border-t border-rimba/15 pt-10 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 id="h-tim" className="text-h3 font-semibold text-tinta">Tim</h2>
          <ul className="grid gap-px overflow-hidden rounded-kartu bg-rimba/10 sm:grid-cols-3">
            {TIM.map((t) => (
              <li key={t.nama + t.peran} className="bg-kertas p-5">
                <p className="font-semibold text-tinta">{t.nama}</p>
                <p className="angka teks-kecil">{t.nim}</p>
                <p className="mt-4 text-[14px] text-tinta-60">{t.peran}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="h-tek" className="mt-16 grid gap-8 border-t border-rimba/15 pt-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 id="h-tek" className="text-h3 font-semibold text-tinta">Teknologi</h2>
            <a className="tautan mt-3 inline-block text-[15px] font-medium text-rimba" href={APP.repo}>Kode sumber di GitHub ↗</a>
          </div>
          <dl className="grid gap-5">
            {STACK.map(([k, v]) => (
              <div key={k} className="grid gap-1 sm:grid-cols-[120px_1fr] sm:gap-6">
                <dt className="label-mono pt-1 text-rimba-500">{k}</dt>
                <dd className="max-w-[60ch] text-[15.5px] leading-7 text-tinta-60">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="h-data" className="mt-16 grid gap-8 border-t border-rimba/15 pt-10 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 id="h-data" className="text-h3 font-semibold text-tinta">Data dan atribusi</h2>
          <div>
            <p className="max-w-[60ch] text-[15.5px] leading-7 text-tinta-60">
              Rekaman berasal dari Speech Noise Dataset karya pengguna Kaggle abdullahhaydarkadolu, dirilis dengan lisensi CC0-1.0 (domain publik).
              Redam memakai subset sekitar 300 rekaman: 100 suara bersih, 150 noise dalam empat kategori, dan 50 rekaman berisik.
              Semuanya diubah ke 16 kHz mono dan dipotong 5 detik, sama dengan notebook laporan.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a className="tombol-garis border-rimba/20 text-rimba hover:bg-rimba/5" href={APP.dataset}>Halaman dataset ↗</a>
              <Link className="tombol-utama" href="/coba">Coba filter</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
