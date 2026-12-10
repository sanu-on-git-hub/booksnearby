import type { Metadata } from 'next';
import Script from 'next/script';
import { Suspense } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { ADSENSE_CLIENT_ID } from '@/lib/config/site';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'BooksNearbyMe — Discover, Buy, Sell, Rent & Swap Books Near You',
    template: '%s | BooksNearbyMe',
  },
  description:
    'Every book deserves another reader. Find fiction, non-fiction, academic, technical, and children’s books from readers in your neighborhood.',
  other: ADSENSE_CLIENT_ID ? { 'google-adsense-account': ADSENSE_CLIENT_ID } : undefined,
  icons: {
    icon: [
      { url: '/icon-192.png?v=3', sizes: '192x192', type: 'image/png' },
      { url: '/favicon.ico?v=3', sizes: 'any' },
    ],
    shortcut: '/favicon.ico?v=3',
    apple: '/apple-icon.png?v=3',
  },
  appleWebApp: {
    capable: true,
    title: 'BooksNearbyMe',
    statusBarStyle: 'default',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Suspense fallback={<div className="h-16 border-b border-border bg-surface" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        {ADSENSE_CLIENT_ID && (
          <Script
            id="google-adsense-script"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
          />
        )}
      </body>
    </html>
  );
}
