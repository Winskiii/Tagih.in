import * as React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { buttonStyles } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17191c]">
      <header className="mx-auto flex h-20 w-full max-w-[1200px] items-center px-6 lg:px-10">
        <Link href="/" aria-label="Tagihin home">
          <Logo size="md" />
        </Link>
      </header>

      <main className="mx-auto flex flex-1 max-w-[680px] flex-col items-center justify-center px-6 py-20 text-center">
        <p className="text-[14px] text-[#979799]">404</p>
        <h1 className="font-serif-display mt-3 text-[40px] leading-[1.2] tracking-[-0.015em] text-[#17191c] sm:text-[64px]">
          This page does <em className="italic">not</em> exist.
        </h1>
        <p className="mt-5 max-w-md text-[17px] leading-[1.45] text-[#777b86]">
          The link may have expired, been regenerated, or moved somewhere quieter.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/app/dashboard"
            className={buttonStyles({ variant: 'primary', size: 'md' })}
          >
            Back to dashboard
          </Link>
          <Link
            href="/"
            className={buttonStyles({ variant: 'ghost', size: 'md' })}
          >
            Go home →
          </Link>
        </div>
      </main>
    </div>
  );
}
