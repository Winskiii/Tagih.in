import * as React from 'react';
import type { Metadata, Viewport } from 'next';
import { Source_Serif_4, Inter } from 'next/font/google';
import { ConditionalAnalytics } from '@/components/compliance/ConditionalAnalytics';
import { CookieConsentBanner } from '@/components/compliance/CookieConsentBanner';
import { ToastProvider } from '@/components/ui/Toast';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ScrollProgress } from '@/components/ui/ScrollProgress';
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
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='32' fill='%2317191c'/%3E%3Ctext x='32' y='44' text-anchor='middle' font-family='Georgia,serif' font-size='38' fill='%23ffffff'%3Et%3C/text%3E%3C/svg%3E";

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('tagihin-theme');
    if (t === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (t === 'light') {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: 'Tagihin — Invoices, written like letters.',
    template: '%s · Tagihin',
  },
  description:
    'Beautiful invoices, local Indonesian payments (QRIS, VA, e-wallet & cards), and a calm view of what you are owed. Built by Winston Juliand.',
  authors: [{ name: 'Winston Juliand' }],
  creator: 'Winston Juliand',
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
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen overflow-x-hidden bg-white text-[#17191c] antialiased transition-colors duration-200 selection:bg-[#fbe1d1] selection:text-[#5d2a1a]">
        <a href="#main-content" className="steep-skip-link">
          Skip to main content
        </a>
        <ToastProvider>
          <ScrollProgress />
          {children}
          <CookieConsentBanner />
          <ThemeToggle />
        </ToastProvider>
        <ConditionalAnalytics />
      </body>
    </html>
  );
}
