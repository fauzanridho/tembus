import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tembus — Persiapan Seleksi CPNS, BUMN, ODP & Karier',
  description:
    'Platform latihan soal terstruktur, tryout berwaktu, dan simulator psikotes interaktif untuk persiapan ODP Perbankan, CPNS, RBB BUMN, TOEFL/IELTS, dan MNC.',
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
