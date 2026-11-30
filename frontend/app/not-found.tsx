import Link from '@/components/Tautan';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';

export default function TidakAda() {
  return (
    <>
      <Nav />
      <main id="isi" className="mx-auto grid min-h-[60vh] max-w-[1240px] place-items-center px-4 py-16 text-center sm:px-6">
        <div>
          <p className="angka text-[clamp(5rem,3rem+10vw,11rem)] font-semibold leading-none tracking-[-0.06em] text-rimba">
            4<span className="text-mint">0</span>4
          </p>
          <h1 className="mt-4 text-h3 font-semibold text-tinta">Halaman ini sudah teredam habis.</h1>
          <p className="mx-auto mt-2 max-w-[42ch] text-[15px] leading-6 text-tinta-60">Alamatnya tidak ada. Mungkin cutoff-nya terlalu rendah.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link className="tombol-utama" href="/coba">Coba filter</Link>
            <Link className="tombol-garis border-rimba/20 text-rimba hover:bg-rimba/5" href="/">Ke beranda</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
