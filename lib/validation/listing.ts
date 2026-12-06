import { z } from 'zod';

export const LISTING_CONDITIONS = ['new', 'new_like', 'good', 'fair', 'poor'] as const;
export const LISTING_TYPES = ['sale', 'rent', 'both', 'swap', 'donate'] as const;
export const PICKUP_DELIVERY_OPTIONS = ['pickup', 'delivery', 'both'] as const;

export const BOOK_CATEGORIES = [
  'Fiction & Novels',
  'Mystery & Thriller',
  'Sci-Fi & Fantasy',
  'Non-Fiction & Self-Help',
  'Biography & History',
  'Business & Finance',
  'Science & Technology',
  'Academic & Textbooks',
  'Competitive Exams',
  'Children & Young Adult',
  'Poetry & Literature',
  'Comics & Manga',
  'Health & Lifestyle',
  'Religion & Philosophy',
  'Rare & Collectibles',
  'Other',
] as const;

export const LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'Marathi',
  'Tamil',
  'Telugu',
  'Bengali',
  'Kannada',
  'Malayalam',
  'Gujarati',
  'Punjabi',
  'Urdu',
  'Other',
] as const;

export const EDUCATION_LEVEL_OPTIONS = [
  'General Reader',
  'Kids (Ages 3–12)',
  'Teens / Young Adult',
  'Class 1–5 (Primary)',
  'Class 6–8 (Middle School)',
  'Class 9–10 (Secondary)',
  'Class 11–12 (Senior Secondary)',
  'College / University (UG)',
  'Postgraduate / Research',
  'JEE / NEET Preparation',
  'UPSC / State PSC / SSC',
  'GATE / CAT / Competitive',
  'Professional / Reference',
] as const;

export const BOARD_OPTIONS = [
  'Paperback',
  'Hardcover / Collector',
  'Box Set / Bundle',
  'CBSE / NCERT',
  'ICSE / ISC',
  'State Board',
  'IB / Cambridge',
  'NTA (JEE / NEET)',
  'University / Autonomous',
  'Other',
] as const;

export const SUBJECT_OPTIONS = [
  'General / Fiction',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science & Coding',
  'Accountancy & Economics',
  'History, Polity & Geography',
  'English & Literature',
  'Engineering & Mechanics',
  'Medical & Pharmacy',
  'Law & Commerce',
  'Complete Class Bundle',
  'Other',
] as const;

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  'New Delhi': { lat: 28.6139, lng: 77.209 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Kolkata: { lat: 22.5726, lng: 88.3639 },
  Bhopal: { lat: 23.2599, lng: 77.4126 },
  Jaipur: { lat: 26.9124, lng: 75.7873 },
  Lucknow: { lat: 26.8467, lng: 80.9462 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Chandigarh: { lat: 30.7333, lng: 76.7794 },
};

export const listingImageInputSchema = z.object({
  storage_path: z.string().min(1),
  public_url: z.string().url(),
});

export const createListingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Book title must be at least 2 characters')
      .max(180, 'Book title must be under 180 characters'),
    author: z.string().trim().max(120).optional().or(z.literal('')),
    isbn: z
      .string()
      .trim()
      .regex(/^(?:\d{10}|\d{13}|)$/, 'ISBN must be 10 or 13 digits (numbers only)')
      .optional()
      .or(z.literal('')),
    publisher: z.string().trim().max(120).optional().or(z.literal('')),
    edition: z.string().trim().max(60).optional().or(z.literal('')),
    category: z.string().trim().min(1, 'Select a category').max(80),
    language: z.string().trim().min(1, 'Select a language').max(40).default('English'),
    class_grade: z.string().trim().max(80).optional().or(z.literal('')),
    board: z.string().trim().max(80).optional().or(z.literal('')),
    subject: z.string().trim().max(80).optional().or(z.literal('')),
    condition: z.enum(LISTING_CONDITIONS),
    listing_type: z.enum(LISTING_TYPES),
    sale_price: z.number().int().min(0).max(100000).nullable(),
    rental_price: z.number().int().min(0).max(50000).nullable(),
    rental_period_days: z.number().int().min(1).max(365).default(30),
    deposit_amount: z.number().int().min(0).max(100000).default(0),
    swap_preferences: z.string().trim().max(500).optional().or(z.literal('')),
    pickup_delivery: z.enum(PICKUP_DELIVERY_OPTIONS).default('pickup'),
    available_qty: z.number().int().min(1).max(50).default(1),
    description: z.string().trim().max(2000).optional().or(z.literal('')),
    pickup_area: z
      .string()
      .trim()
      .min(2, 'Enter an approximate pickup area or landmark')
      .max(120),
    city: z.string().trim().min(2, 'Enter your city').max(80),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    status: z.enum(['active', 'draft']).default('active'),
    images: z.array(listingImageInputSchema).max(4, 'Maximum 4 photos per listing'),
  })
  .superRefine((data, ctx) => {
    if ((data.listing_type === 'sale' || data.listing_type === 'both') && data.sale_price === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sale_price'],
        message: 'Selling price is required when listing for sale.',
      });
    }
    if (
      (data.listing_type === 'rent' || data.listing_type === 'both') &&
      data.rental_price === null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rental_price'],
        message: 'Rental price is required when listing for rent.',
      });
    }
  });

export type CreateListingInput = z.infer<typeof createListingSchema>;

export const wantedRequestSchema = z.object({
  title: z.string().trim().min(2, 'Enter a book title or topic').max(180),
  author: z.string().trim().max(120).optional().or(z.literal('')),
  isbn: z
    .string()
    .trim()
    .regex(/^(?:\d{10}|\d{13}|)$/, 'ISBN must be 10 or 13 digits')
    .optional()
    .or(z.literal('')),
  category: z.string().trim().min(1).max(80),
  language: z.string().trim().min(1).max(40).default('English'),
  edition_preference: z.string().trim().max(80).optional().or(z.literal('')),
  transaction_preference: z.enum(['buy', 'rent', 'swap', 'any']).default('buy'),
  budget: z.number().int().min(0).max(100000).nullable(),
  pickup_area: z.string().trim().min(2, 'Enter an area or neighborhood').max(120),
  city: z.string().trim().min(2).max(80),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius_km: z.number().int().min(1).max(200).default(15),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export type WantedRequestInput = z.infer<typeof wantedRequestSchema>;
