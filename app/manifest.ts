import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'BooksNearby — Find · Buy · Sell · Rent · Exchange',
    short_name: 'BooksNearby',
    description:
      'Every book deserves another reader. Discover books to buy, sell, rent, swap, or donate near you.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fffdf7',
    theme_color: '#f97316',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
