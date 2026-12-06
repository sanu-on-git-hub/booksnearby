import { SAMPLE_LISTINGS } from '@/lib/data/sample-listings';
import { createClient } from '@/lib/supabase/server';
import type { BookListingCard } from '@/types/domain';

const SAMPLE_TRENDING_IDS = ['sample-1', 'sample-2', 'sample-5', 'sample-4'];

export async function getTrendingListings(limit = 4): Promise<{
  listings: BookListingCard[];
  isPreview: boolean;
}> {
  const supabase = await createClient();

  if (supabase) {
    const { data, error } = await supabase.rpc('get_trending_listings', {
      p_limit: limit,
    });
    if (!error && Array.isArray(data)) {
      return { listings: data as BookListingCard[], isPreview: false };
    }
    return { listings: [], isPreview: false };
  }

  const picks = SAMPLE_TRENDING_IDS.map((id) =>
    SAMPLE_LISTINGS.find((item) => item.id === id),
  ).filter((item): item is BookListingCard => Boolean(item));

  return { listings: picks.slice(0, limit), isPreview: true };
}
