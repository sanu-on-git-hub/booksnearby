export type ListingCondition = 'new' | 'new_like' | 'good' | 'fair' | 'poor';
export type ListingType = 'sale' | 'rent' | 'both' | 'swap' | 'donate';
export type PickupDeliveryOption = 'pickup' | 'delivery' | 'both';
export type ListingStatus =
  | 'draft'
  | 'active'
  | 'reserved'
  | 'sold'
  | 'rented_out'
  | 'archived'
  | 'removed';

export interface Category {
  id: string;
  kind: 'education_level' | 'board' | 'subject';
  name: string;
  slug: string;
  sort_order: number;
}

export interface BookListingCard {
  id: string;
  owner_id: string;
  owner_name: string;
  owner_rating: number;
  title: string;
  author: string | null;
  isbn: string | null;
  edition: string | null;
  category?: string | null;
  language?: string | null;
  class_grade: string | null;
  board: string | null;
  subject: string | null;
  condition: ListingCondition;
  listing_type: ListingType;
  sale_price: number | null;
  rental_price: number | null;
  rental_period_days: number;
  deposit_amount: number;
  swap_preferences?: string | null;
  pickup_delivery?: PickupDeliveryOption | null;
  pickup_area: string;
  city: string;
  lat?: number | null;
  lng?: number | null;
  distance_km: number | null;
  primary_image_url: string | null;
  created_at: string;
}

export interface WantedRequestItem {
  id: string;
  user_id: string;
  requester_name?: string;
  title: string;
  author: string | null;
  isbn: string | null;
  category: string | null;
  language: string;
  edition_preference: string | null;
  transaction_preference: 'buy' | 'rent' | 'swap' | 'any';
  budget: number | null;
  pickup_area: string;
  city: string;
  radius_km: number;
  notes: string | null;
  status: 'open' | 'fulfilled' | 'closed' | 'removed';
  created_at: string;
}

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: 'New',
  new_like: 'Like New',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

export const CONDITION_DESCRIPTIONS: Record<ListingCondition, string> = {
  new: 'Unread, crisp pages, no markings',
  new_like: 'Read once, minimal wear, clean pages',
  good: 'Intact spine, light notes or shelf wear',
  fair: 'Visible wear/highlights, fully readable',
  poor: 'Heavy wear or loose cover, still complete',
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  sale: 'For Sale',
  rent: 'For Rent',
  both: 'Buy or Rent',
  swap: 'Swap',
  donate: 'Free / Donate',
};

export const PICKUP_DELIVERY_LABELS: Record<PickupDeliveryOption, string> = {
  pickup: 'Public Pickup Only',
  delivery: 'Local Delivery Available',
  both: 'Pickup or Local Delivery',
};
