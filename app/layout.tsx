import * as React from 'react';
import type { Metadata } from 'next';
import { Source_Serif_4, Inter } from 'next/font/google';
import { ToastProvider } from '@/components/ui/Toast';
import '@/styles/globals.css';

const sourceSerif4 = Source_Serif_4({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-source-serif-4',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const faviconSvg =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='32' fill='%2317191c'/%3E%3Ctext x='32' y='44' text-anchor='middle' font-family='Georgia,serif' font-style='italic' font-size='38' fill='%23ffffff'%3Et%3C/text%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: {
    default: 'Tagihin — Invoices, written like letters.',
    template: '%s · Tagihin',
  },
  description:
    'Beautiful invoices, local Indonesian payments (QRIS, VA, e-wallet & cards), and a calm view of what you are owed.',
  icons: {
    icon: faviconSvg,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sourceSerif4.variable} ${inter.variable}`}
    >
      <body className="min-h-screen bg-white text-[#17191c] antialiased selection:bg-[#fbe1d1] selection:text-[#5d2a1a]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
