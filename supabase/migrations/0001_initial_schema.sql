-- BookLoop Initial Database Schema (PostgreSQL + PostGIS)
-- Run via Supabase SQL Editor or `supabase db push`

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- Helper Trigger: updated_at
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 80),
  avatar_url text,
  phone text,
  show_phone boolean NOT NULL DEFAULT false,
  bio text CHECK (char_length(bio) <= 500),
  city text,
  neighborhood text,
  location extensions.geography(Point, 4326),
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_suspended boolean NOT NULL DEFAULT false,
  rating_avg numeric(3, 2) NOT NULL DEFAULT 0.00,
  rating_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
BEGIN
  v_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    split_part(COALESCE(NEW.email, 'Student'), '@', 1)
  );
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, left(v_name, 80))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. categories (Education levels, boards, subjects)
-- ---------------------------------------------------------------------------
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('education_level', 'board', 'subject')),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_categories_kind_active ON public.categories (kind, is_active, sort_order);

-- ---------------------------------------------------------------------------
-- 3. books (Normalized reference catalog)
-- ---------------------------------------------------------------------------
CREATE TABLE public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn_10 text,
  isbn_13 text,
  title text NOT NULL,
  author text,
  publisher text,
  edition text,
  education_level text,
  board text,
  subject text,
  language text NOT NULL DEFAULT 'English',
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' ||
      coalesce(author, '') || ' ' ||
      coalesce(publisher, '') || ' ' ||
      coalesce(subject, '') || ' ' ||
      coalesce(isbn_10, '') || ' ' ||
      coalesce(isbn_13, '')
    )
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_books_fts ON public.books USING GIN (search_tsv);
CREATE INDEX idx_books_isbn13 ON public.books (isbn_13) WHERE isbn_13 IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. listings (Sale & Rental listings)
-- ---------------------------------------------------------------------------
CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 180),
  isbn text,
  author text,
  publisher text,
  edition text,
  class_grade text,
  board text,
  subject text,
  condition text NOT NULL CHECK (condition IN ('new_like', 'good', 'fair', 'worn')),
  listing_type text NOT NULL CHECK (listing_type IN ('sale', 'rent', 'both')),
  sale_price integer CHECK (sale_price IS NULL OR sale_price >= 0),
  rental_price integer CHECK (rental_price IS NULL OR rental_price >= 0),
  rental_period_days integer NOT NULL DEFAULT 30 CHECK (rental_period_days BETWEEN 1 AND 365),
  deposit_amount integer NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  available_qty integer NOT NULL DEFAULT 1 CHECK (available_qty >= 0),
  description text CHECK (char_length(description) <= 2000),
  pickup_area text NOT NULL,
  city text NOT NULL,
  location extensions.geography(Point, 4326) NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'active', 'reserved', 'sold', 'rented_out', 'archived', 'removed')
  ),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '90 days'),
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' ||
      coalesce(author, '') || ' ' ||
      coalesce(subject, '') || ' ' ||
      coalesce(board, '') || ' ' ||
      coalesce(class_grade, '') || ' ' ||
      coalesce(isbn, '')
    )
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_listing_pricing CHECK (
    (listing_type = 'sale' AND sale_price IS NOT NULL) OR
    (listing_type = 'rent' AND rental_price IS NOT NULL) OR
    (listing_type = 'both' AND sale_price IS NOT NULL AND rental_price IS NOT NULL)
  )
);

CREATE TRIGGER trg_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_listings_location ON public.listings USING GIST (location);
CREATE INDEX idx_listings_fts ON public.listings USING GIN (search_tsv);
CREATE INDEX idx_listings_active_created ON public.listings (created_at DESC) WHERE status = 'active';
CREATE INDEX idx_listings_owner ON public.listings (owner_id, status);

-- ---------------------------------------------------------------------------
-- 5. listing_images
-- ---------------------------------------------------------------------------
CREATE TABLE public.listing_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  public_url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_listing_images_listing ON public.listing_images (listing_id, sort_order);

-- ---------------------------------------------------------------------------
-- 6. favorites
-- ---------------------------------------------------------------------------
CREATE TABLE public.favorites (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);

-- ---------------------------------------------------------------------------
-- 7. conversations & 8. messages
-- ---------------------------------------------------------------------------
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  is_blocked boolean NOT NULL DEFAULT false,
  blocked_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_distinct_participants CHECK (buyer_id <> seller_id),
  UNIQUE (listing_id, buyer_id)
);

CREATE INDEX idx_conversations_buyer ON public.conversations (buyer_id, last_message_at DESC);
CREATE INDEX idx_conversations_seller ON public.conversations (seller_id, last_message_at DESC);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation_created ON public.messages (conversation_id, created_at ASC);

CREATE OR REPLACE FUNCTION public.bump_conversation_last_message()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.conversations
  SET last_message_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_messages_bump_conversation
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.bump_conversation_last_message();

-- ---------------------------------------------------------------------------
-- 9. orders (In-person sale tracking)
-- ---------------------------------------------------------------------------
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  agreed_price integer NOT NULL CHECK (agreed_price >= 0),
  status text NOT NULL DEFAULT 'reserved' CHECK (
    status IN ('reserved', 'buyer_confirmed', 'seller_confirmed', 'completed', 'cancelled')
  ),
  buyer_confirmed_at timestamptz,
  seller_confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 10. rentals & 11. rental_payments
-- ---------------------------------------------------------------------------
CREATE TABLE public.rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  renter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  due_date date NOT NULL,
  returned_at timestamptz,
  rental_fee integer NOT NULL CHECK (rental_fee >= 0),
  deposit_amount integer NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  status text NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'active', 'overdue', 'return_pending', 'returned', 'disputed', 'cancelled')
  ),
  damage_notes text CHECK (char_length(damage_notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_rental_dates CHECK (due_date >= start_date)
);

CREATE TRIGGER trg_rentals_updated_at
  BEFORE UPDATE ON public.rentals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.rental_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL REFERENCES public.rentals(id) ON DELETE CASCADE,
  payment_type text NOT NULL CHECK (
    payment_type IN ('rental_fee', 'deposit_held', 'deposit_refunded', 'damage_deduction')
  ),
  amount integer NOT NULL CHECK (amount >= 0),
  method text NOT NULL DEFAULT 'offline_cash_upi',
  confirmed_by_owner boolean NOT NULL DEFAULT false,
  confirmed_by_renter boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 12. reviews
-- ---------------------------------------------------------------------------
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_review_self CHECK (reviewer_id <> reviewee_id)
);

CREATE OR REPLACE FUNCTION public.recompute_profile_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target uuid;
BEGIN
  v_target := COALESCE(NEW.reviewee_id, OLD.reviewee_id);
  UPDATE public.profiles
  SET
    rating_avg = COALESCE((SELECT round(avg(rating)::numeric, 2) FROM public.reviews WHERE reviewee_id = v_target), 0.00),
    rating_count = (SELECT count(*) FROM public.reviews WHERE reviewee_id = v_target)
  WHERE id = v_target;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_reviews_recompute
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recompute_profile_rating();

-- ---------------------------------------------------------------------------
-- 13. reports
-- ---------------------------------------------------------------------------
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('listing', 'user', 'message')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 120),
  details text CHECK (char_length(details) <= 1500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 14. notifications
-- ---------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);

-- ---------------------------------------------------------------------------
-- 15. advertisements (Dormant in MVP; ready for Phase 9)
-- ---------------------------------------------------------------------------
CREATE TABLE public.advertisements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_name text NOT NULL,
  slot text NOT NULL CHECK (slot IN ('feed_banner', 'sponsored_listing', 'sidebar')),
  title text NOT NULL,
  image_url text,
  target_url text NOT NULL,
  city text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT false,
  impressions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 16. audit_logs
-- ---------------------------------------------------------------------------
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created ON public.audit_logs (created_at DESC);
