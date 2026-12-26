'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RefreshCw, WifiOff } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App error boundary:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center px-5 py-12">
      <div className="max-w-md w-full rounded-2xl border border-[#EAECF0] bg-white p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#4C3EE8] flex items-center justify-center mx-auto mb-4">
          <WifiOff className="w-6 h-6" />
        </div>
        <h1 className="text-[19px] font-bold text-[#101828]">
          Gagal memuat data sementara
        </h1>
        <p className="text-[13.5px] text-[#667085] mt-2 leading-relaxed">
          Koneksi basis data sedang bangun atau jaringan sempat terputus. Silakan coba muat ulang beberapa detik lagi.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Muat Ulang
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium transition-colors"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
