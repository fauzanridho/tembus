import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tembus — All-in-One Career & Recruitment Exam Prep',
  description:
    'Platform latihan terpadu untuk seleksi ODP BUMN/Perbankan, CPNS SKD/SKB IT, RBB BUMN, TOEFL/IELTS/TOEIC, SHL/SJT, dan simulator psikotes interaktif.',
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
