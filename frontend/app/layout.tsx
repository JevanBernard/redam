import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/schibsted-grotesk';
import './globals.css';
import { APP } from '@/lib/teks';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: APP.judul, template: `%s · ${APP.nama}` },
  description: APP.deskripsi,
  openGraph: { title: APP.judul, description: APP.deskripsi, type: 'website', locale: 'id_ID', siteName: APP.nama, images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Redam: geser garis cutoff, dengar noise-nya hilang' }] },
  twitter: { card: 'summary_large_image', title: APP.judul, description: APP.deskripsi, images: ['/og.png'] },
};

export const viewport: Viewport = { themeColor: '#0B3B2C', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <a href="#isi" className="lompat">Lompat ke isi utama</a>
        {children}
      </body>
    </html>
  );
}
