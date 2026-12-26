import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#4C3EE8',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Tembus — Persiapan Seleksi CPNS, BUMN, ODP & Karier',
  description:
    'Platform latihan soal terstruktur, tryout berwaktu, dan simulator psikotes interaktif untuk persiapan ODP Perbankan, CPNS, RBB BUMN, TOEFL/IELTS, dan MNC.',
  applicationName: 'Tembus',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Tembus',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: [{ url: '/icons/icon-192.png', type: 'image/png' }],
    apple: [
      {
        url: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans bg-white text-[#101828] antialiased">
        {children}
      </body>
    </html>
  );
}
