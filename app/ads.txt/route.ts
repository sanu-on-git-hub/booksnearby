import { NextResponse } from 'next/server';
import { ADSENSE_CLIENT_ID } from '@/lib/config/site';

export async function GET() {
  if (!ADSENSE_CLIENT_ID) {
    return new NextResponse(
      '# Configure NEXT_PUBLIC_ADSENSE_CLIENT_ID (e.g. ca-pub-1234567890123456) to publish your Google AdSense publisher line.\n',
      {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      },
    );
  }

  const publisherId = ADSENSE_CLIENT_ID.replace(/^ca-/, '').trim();
  const body = `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
