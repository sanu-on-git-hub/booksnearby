import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://booksnearby.workers.dev';
  const lastModified = new Date('2026-12-06T00:00:00.000Z');

  return [
    { url: `${baseUrl}/`, lastModified, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/marketplace`, lastModified, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${baseUrl}/categories`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/nearby`, lastModified, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${baseUrl}/wanted`, lastModified, changeFrequency: 'hourly', priority: 0.8 },
    { url: `${baseUrl}/guides`, lastModified, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/about`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/safety`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/help`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/community-standards`, lastModified, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/privacy`, lastModified, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified, changeFrequency: 'monthly', priority: 0.4 },
  ];
}
