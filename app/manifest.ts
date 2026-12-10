import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'BooksNearbyMe — Find · Buy · Sell · Rent · Exchange',
    short_name: 'BooksNearbyMe',
    description:
      'Every book deserves another reader. Discover books to buy, sell, rent, swap, or donate near you.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf9f7',
    theme_color: '#dc2626',
    icons: [
      {
        src: '/icon-192.png?v=3',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png?v=3',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
