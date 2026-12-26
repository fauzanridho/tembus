'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) {
        setError(res.error.message || 'Email atau kata sandi tidak sesuai.');
        setLoading(false);
        return;
      }

      router.push(nextUrl.startsWith('/') ? nextUrl : '/');
      router.refresh();
    } catch {
      setError('Gagal terhubung. Silakan coba lagi.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085] hover:text-[#101828]"
          >
            <ArrowLeft className="w-4 h-4" />
            Beranda
          </Link>
          <div className="flex items-center gap-2">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect x="3" y="4" width="14" height="6" rx="3" fill="#4C3EE8" />
              <rect x="9" y="11" width="6" height="13" rx="3" fill="#4C3EE8" />
              <rect x="17" y="11" width="8" height="6" rx="3" fill="#7C72F2" />
              <circle cx="21" cy="21" r="3" fill="#10B981" />
            </svg>
            <span className="text-[16px] font-bold text-[#101828]">Tembus</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 sm:p-7">
          <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
            Masuk ke akunmu
          </h1>
          <p className="text-[13px] text-[#667085] mt-1">
            Lanjutkan latihan, simpan catatan belajar, dan pantau perkembangan akurasimu.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[12px] font-semibold text-[#344054] mb-1.5"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-lg border border-[#D0D5DD] focus:outline-none focus:border-[#4C3EE8]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[12px] font-semibold text-[#344054] mb-1.5"
              >
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-lg border border-[#D0D5DD] focus:outline-none focus:border-[#4C3EE8]"
              />
            </div>

            {error ? (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[12px] font-medium text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[14px] font-semibold transition-colors disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="text-[13px] text-[#667085] text-center mt-5">
            Belum punya akun?{' '}
            <Link
              href={`/register${nextUrl !== '/' ? `?next=${encodeURIComponent(nextUrl)}` : ''}`}
              className="font-semibold text-[#4C3EE8] hover:underline"
            >
              Daftar sekarang
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F9FAFB]" />}>
      <LoginForm />
    </Suspense>
  );
}
