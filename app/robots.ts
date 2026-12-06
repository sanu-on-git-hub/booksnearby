import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://booksnearby.pages.dev';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/marketplace',
          '/categories',
          '/nearby',
          '/wanted',
          '/about',
          '/safety',
          '/help',
          '/guides',
          '/community-standards',
          '/privacy',
          '/terms',
        ],
        disallow: ['/admin', '/dashboard', '/messages', '/profile', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
