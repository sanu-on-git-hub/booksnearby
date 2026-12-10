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
  v_role text;
BEGIN
  v_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    split_part(COALESCE(NEW.email, 'Reader'), '@', 1)
  );
  v_role := CASE
    WHEN lower(COALESCE(NEW.email, '')) = 'xyz733954@gmail.com' THEN 'admin'
    ELSE 'user'
  END;
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (NEW.id, left(v_name, 80), v_role)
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
-- BookLoop Row Level Security (RLS) & Storage Policies
-- Ensures strict data isolation across all 16 core tables

-- ---------------------------------------------------------------------------
-- Helper: Server-verified Admin check (bypasses RLS safely via SECURITY DEFINER)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_suspended = false
  );
$$;

-- Guard sensitive profile columns from self-escalation
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    NEW.role := OLD.role;
    NEW.is_suspended := OLD.is_suspended;
    NEW.rating_avg := OLD.rating_avg;
    NEW.rating_count := OLD.rating_count;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard ON public.profiles;
CREATE TRIGGER trg_profiles_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_sensitive_fields();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
CREATE POLICY "Public profiles are viewable"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- ---------------------------------------------------------------------------
-- 2. categories & 3. books
-- ---------------------------------------------------------------------------
CREATE POLICY "Categories are publicly readable"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Only admins manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Books catalog is publicly readable"
  ON public.books FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can add catalog books"
  ON public.books FOR INSERT
  WITH CHECK (public.is_active_user());

CREATE POLICY "Admins manage catalog books"
  ON public.books FOR UPDATE
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. listings & 5. listing_images
-- ---------------------------------------------------------------------------
CREATE POLICY "Active listings are publicly readable"
  ON public.listings FOR SELECT
  USING (
    status IN ('active', 'reserved')
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "Active users can create own listings"
  ON public.listings FOR INSERT
  WITH CHECK (auth.uid() = owner_id AND public.is_active_user());

CREATE POLICY "Owners or admins can update listings"
  ON public.listings FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_admin())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin());

CREATE POLICY "Owners or admins can delete listings"
  ON public.listings FOR DELETE
  USING (auth.uid() = owner_id OR public.is_admin());

CREATE POLICY "Listing images follow parent listing visibility"
  ON public.listing_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id
        AND (l.status IN ('active', 'reserved') OR l.owner_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Owners can manage listing images"
  ON public.listing_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND (l.owner_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND (l.owner_id = auth.uid() OR public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 6. favorites
-- ---------------------------------------------------------------------------
CREATE POLICY "Users manage own favorites"
  ON public.favorites FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 7. conversations & 8. messages
-- ---------------------------------------------------------------------------
CREATE POLICY "Participants can view conversations"
  ON public.conversations FOR SELECT
  USING (auth.uid() IN (buyer_id, seller_id) OR public.is_admin());

CREATE POLICY "Buyers can start conversations"
  ON public.conversations FOR INSERT
  WITH CHECK (
    auth.uid() = buyer_id
    AND buyer_id <> seller_id
    AND public.is_active_user()
  );

CREATE POLICY "Participants can block or update conversations"
  ON public.conversations FOR UPDATE
  USING (auth.uid() IN (buyer_id, seller_id) OR public.is_admin())
  WITH CHECK (auth.uid() IN (buyer_id, seller_id) OR public.is_admin());

CREATE POLICY "Participants can read conversation messages"
  ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (auth.uid() IN (c.buyer_id, c.seller_id) OR public.is_admin())
    )
  );

CREATE POLICY "Participants can send messages when not blocked"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND auth.uid() IN (c.buyer_id, c.seller_id)
        AND c.is_blocked = false
    )
  );

CREATE POLICY "Participants can mark messages read"
  ON public.messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND auth.uid() IN (c.buyer_id, c.seller_id)
    )
  );

-- ---------------------------------------------------------------------------
-- 9. orders, 10. rentals, 11. rental_payments
-- ---------------------------------------------------------------------------
CREATE POLICY "Order participants and admins can view"
  ON public.orders FOR SELECT
  USING (auth.uid() IN (buyer_id, seller_id) OR public.is_admin());

CREATE POLICY "Buyers or sellers can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() IN (buyer_id, seller_id) AND public.is_active_user());

CREATE POLICY "Order participants can update orders"
  ON public.orders FOR UPDATE
  USING (auth.uid() IN (buyer_id, seller_id) OR public.is_admin());

CREATE POLICY "Rental participants and admins can view"
  ON public.rentals FOR SELECT
  USING (auth.uid() IN (renter_id, owner_id) OR public.is_admin());

CREATE POLICY "Rental participants can create rentals"
  ON public.rentals FOR INSERT
  WITH CHECK (auth.uid() IN (renter_id, owner_id) AND public.is_active_user());

CREATE POLICY "Rental participants can update rentals"
  ON public.rentals FOR UPDATE
  USING (auth.uid() IN (renter_id, owner_id) OR public.is_admin());

CREATE POLICY "Rental payment logs visible to participants"
  ON public.rental_payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.rentals r
      WHERE r.id = rental_id
        AND (auth.uid() IN (r.renter_id, r.owner_id) OR public.is_admin())
    )
  );

CREATE POLICY "Rental participants can log payment acknowledgements"
  ON public.rental_payments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.rentals r
      WHERE r.id = rental_id
        AND (auth.uid() IN (r.renter_id, r.owner_id) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rentals r
      WHERE r.id = rental_id
        AND (auth.uid() IN (r.renter_id, r.owner_id) OR public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 12. reviews
-- ---------------------------------------------------------------------------
CREATE POLICY "Reviews are publicly readable"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "Users can create own reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = reviewer_id AND public.is_active_user());

-- ---------------------------------------------------------------------------
-- 13. reports
-- ---------------------------------------------------------------------------
CREATE POLICY "Users view own reports; admins view all"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_admin());

CREATE POLICY "Authenticated users can submit reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id AND public.is_active_user());

CREATE POLICY "Admins resolve reports"
  ON public.reports FOR UPDATE
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 14. notifications
-- ---------------------------------------------------------------------------
CREATE POLICY "Users read and update own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 15. advertisements & 16. audit_logs
-- ---------------------------------------------------------------------------
CREATE POLICY "Active ads are publicly readable"
  ON public.advertisements FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins manage advertisements"
  ON public.advertisements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins view and write audit logs"
  ON public.audit_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- Supabase Storage Bucket & Policies (`listing-photos`)
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listing-photos',
  'listing-photos',
  true,
  524288,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Public read access for listing photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'listing-photos');

CREATE POLICY "Authenticated users upload photos into own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'listing-photos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own listing photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'listing-photos'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
-- PostGIS Spatial Search & Marketplace Query RPC

CREATE OR REPLACE FUNCTION public.search_nearby_listings(
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_radius_km double precision DEFAULT 15,
  p_query text DEFAULT NULL,
  p_listing_type text DEFAULT NULL,
  p_class_grade text DEFAULT NULL,
  p_board text DEFAULT NULL,
  p_condition text DEFAULT NULL,
  p_max_price integer DEFAULT NULL,
  p_sort text DEFAULT 'nearest',
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_rating numeric,
  title text,
  author text,
  isbn text,
  edition text,
  class_grade text,
  board text,
  subject text,
  condition text,
  listing_type text,
  sale_price integer,
  rental_price integer,
  rental_period_days integer,
  deposit_amount integer,
  pickup_area text,
  city text,
  distance_km double precision,
  primary_image_url text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH origin AS (
    SELECT CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL
        THEN extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography
      ELSE NULL
    END AS pt
  )
  SELECT
    l.id,
    l.owner_id,
    p.display_name AS owner_name,
    p.rating_avg AS owner_rating,
    l.title,
    l.author,
    l.isbn,
    l.edition,
    l.class_grade,
    l.board,
    l.subject,
    l.condition,
    l.listing_type,
    l.sale_price,
    l.rental_price,
    l.rental_period_days,
    l.deposit_amount,
    l.pickup_area,
    l.city,
    CASE
      WHEN o.pt IS NOT NULL
        THEN round((extensions.ST_Distance(l.location, o.pt) / 1000.0)::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km,
    (
      SELECT li.public_url
      FROM public.listing_images li
      WHERE li.listing_id = l.id
      ORDER BY li.sort_order ASC, li.created_at ASC
      LIMIT 1
    ) AS primary_image_url,
    l.created_at
  FROM public.listings l
  JOIN public.profiles p ON p.id = l.owner_id
  CROSS JOIN origin o
  WHERE l.status = 'active'
    AND l.expires_at > now()
    AND p.is_suspended = false
    AND (
      o.pt IS NULL
      OR extensions.ST_DWithin(l.location, o.pt, greatest(p_radius_km, 0.25) * 1000.0)
    )
    AND (
      p_query IS NULL
      OR trim(p_query) = ''
      OR l.search_tsv @@ plainto_tsquery('english', trim(p_query))
      OR l.title ILIKE '%' || trim(p_query) || '%'
      OR coalesce(l.isbn, '') ILIKE '%' || trim(p_query) || '%'
    )
    AND (
      p_listing_type IS NULL
      OR p_listing_type = 'all'
      OR l.listing_type = p_listing_type
      OR l.listing_type = 'both'
    )
    AND (p_class_grade IS NULL OR l.class_grade = p_class_grade)
    AND (p_board IS NULL OR l.board = p_board)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (
      p_max_price IS NULL
      OR coalesce(l.sale_price, l.rental_price, 0) <= p_max_price
    )
  ORDER BY
    CASE WHEN p_sort = 'nearest' AND o.pt IS NOT NULL THEN extensions.ST_Distance(l.location, o.pt) END ASC NULLS LAST,
    CASE WHEN p_sort = 'lowest_price' THEN coalesce(l.sale_price, l.rental_price, 999999) END ASC NULLS LAST,
    l.created_at DESC
  LIMIT least(greatest(p_limit, 1), 50)
  OFFSET greatest(p_offset, 0);
$$;
-- Milestone 3 Migration:
-- 1. Include fuzzed lat/lng in search_nearby_listings for OpenStreetMap pins
-- 2. Enable Supabase Realtime on messages & notifications

DROP FUNCTION IF EXISTS public.search_nearby_listings(
  double precision,
  double precision,
  double precision,
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer,
  integer
);

CREATE OR REPLACE FUNCTION public.search_nearby_listings(
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_radius_km double precision DEFAULT 15,
  p_query text DEFAULT NULL,
  p_listing_type text DEFAULT NULL,
  p_class_grade text DEFAULT NULL,
  p_board text DEFAULT NULL,
  p_condition text DEFAULT NULL,
  p_max_price integer DEFAULT NULL,
  p_sort text DEFAULT 'nearest',
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_rating numeric,
  title text,
  author text,
  isbn text,
  edition text,
  class_grade text,
  board text,
  subject text,
  condition text,
  listing_type text,
  sale_price integer,
  rental_price integer,
  rental_period_days integer,
  deposit_amount integer,
  pickup_area text,
  city text,
  lat double precision,
  lng double precision,
  distance_km double precision,
  primary_image_url text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH origin AS (
    SELECT CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL
        THEN extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography
      ELSE NULL
    END AS pt
  )
  SELECT
    l.id,
    l.owner_id,
    p.display_name AS owner_name,
    p.rating_avg AS owner_rating,
    l.title,
    l.author,
    l.isbn,
    l.edition,
    l.class_grade,
    l.board,
    l.subject,
    l.condition,
    l.listing_type,
    l.sale_price,
    l.rental_price,
    l.rental_period_days,
    l.deposit_amount,
    l.pickup_area,
    l.city,
    extensions.ST_Y(l.location::extensions.geometry) AS lat,
    extensions.ST_X(l.location::extensions.geometry) AS lng,
    CASE
      WHEN o.pt IS NOT NULL
        THEN round((extensions.ST_Distance(l.location, o.pt) / 1000.0)::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km,
    (
      SELECT li.public_url
      FROM public.listing_images li
      WHERE li.listing_id = l.id
      ORDER BY li.sort_order ASC, li.created_at ASC
      LIMIT 1
    ) AS primary_image_url,
    l.created_at
  FROM public.listings l
  JOIN public.profiles p ON p.id = l.owner_id
  CROSS JOIN origin o
  WHERE l.status = 'active'
    AND l.expires_at > now()
    AND p.is_suspended = false
    AND (
      o.pt IS NULL
      OR extensions.ST_DWithin(l.location, o.pt, greatest(p_radius_km, 0.25) * 1000.0)
    )
    AND (
      p_query IS NULL
      OR trim(p_query) = ''
      OR l.search_tsv @@ plainto_tsquery('english', trim(p_query))
      OR l.title ILIKE '%' || trim(p_query) || '%'
      OR coalesce(l.isbn, '') ILIKE '%' || trim(p_query) || '%'
    )
    AND (
      p_listing_type IS NULL
      OR p_listing_type = 'all'
      OR l.listing_type = p_listing_type
      OR l.listing_type = 'both'
    )
    AND (p_class_grade IS NULL OR l.class_grade = p_class_grade)
    AND (p_board IS NULL OR l.board = p_board)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (
      p_max_price IS NULL
      OR coalesce(l.sale_price, l.rental_price, 0) <= p_max_price
    )
  ORDER BY
    CASE WHEN p_sort = 'nearest' AND o.pt IS NOT NULL THEN extensions.ST_Distance(l.location, o.pt) END ASC NULLS LAST,
    CASE WHEN p_sort = 'lowest_price' THEN coalesce(l.sale_price, l.rental_price, 999999) END ASC NULLS LAST,
    l.created_at DESC
  LIMIT least(greatest(p_limit, 1), 50)
  OFFSET greatest(p_offset, 0);
$$;

-- Enable Supabase Realtime for live chat & notifications (safe if already added)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;

-- Automatically create a notification for the recipient when a new chat message arrives
CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recipient uuid;
  v_sender_name text;
  v_book_title text;
BEGIN
  SELECT
    CASE WHEN c.buyer_id = NEW.sender_id THEN c.seller_id ELSE c.buyer_id END,
    l.title
  INTO v_recipient, v_book_title
  FROM public.conversations c
  JOIN public.listings l ON l.id = c.listing_id
  WHERE c.id = NEW.conversation_id;

  IF v_recipient IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT display_name INTO v_sender_name
  FROM public.profiles
  WHERE id = NEW.sender_id;

  INSERT INTO public.notifications (user_id, type, title, body, link)
  VALUES (
    v_recipient,
    'new_message',
    coalesce(v_sender_name, 'A student') || ' messaged you',
    coalesce(v_book_title, 'Book inquiry') || ': ' || left(NEW.body, 100),
    '/messages/' || NEW.conversation_id::text
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_notify_recipient ON public.messages;
CREATE TRIGGER trg_messages_notify_recipient
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_message();
-- BooksNearby Expansion Migration (All Readers, Swap, Donate, Wanted Requests, Blocks)

-- 1. Expand listings for all readers + swap/donate + edit support
ALTER TABLE public.listings
  DROP CONSTRAINT IF EXISTS listings_condition_check,
  DROP CONSTRAINT IF EXISTS listings_listing_type_check,
  DROP CONSTRAINT IF EXISTS chk_listing_pricing;

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'English',
  ADD COLUMN IF NOT EXISTS swap_preferences text CHECK (char_length(swap_preferences) <= 500),
  ADD COLUMN IF NOT EXISTS pickup_delivery text NOT NULL DEFAULT 'pickup'
    CHECK (pickup_delivery IN ('pickup', 'delivery', 'both')),
  ADD COLUMN IF NOT EXISTS moderation_state text NOT NULL DEFAULT 'approved'
    CHECK (moderation_state IN ('approved', 'flagged', 'removed'));

ALTER TABLE public.listings
  ADD CONSTRAINT listings_condition_check
    CHECK (condition IN ('new', 'new_like', 'good', 'fair', 'poor', 'worn')),
  ADD CONSTRAINT listings_listing_type_check
    CHECK (listing_type IN ('sale', 'rent', 'both', 'swap', 'donate')),
  ADD CONSTRAINT chk_listing_pricing CHECK (
    (listing_type = 'sale' AND sale_price IS NOT NULL) OR
    (listing_type = 'rent' AND rental_price IS NOT NULL) OR
    (listing_type = 'both' AND sale_price IS NOT NULL AND rental_price IS NOT NULL) OR
    (listing_type IN ('swap', 'donate'))
  );

-- 2. Wanted Requests ("Books people are looking for")
CREATE TABLE IF NOT EXISTS public.wanted_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 180),
  author text,
  isbn text,
  category text,
  language text NOT NULL DEFAULT 'English',
  edition_preference text,
  transaction_preference text NOT NULL DEFAULT 'buy'
    CHECK (transaction_preference IN ('buy', 'rent', 'swap', 'any')),
  budget integer CHECK (budget IS NULL OR budget >= 0),
  pickup_area text NOT NULL,
  city text NOT NULL,
  location extensions.geography(Point, 4326) NOT NULL,
  radius_km integer NOT NULL DEFAULT 15 CHECK (radius_km BETWEEN 1 AND 200),
  notes text CHECK (char_length(notes) <= 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed', 'removed')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_wanted_requests_updated_at ON public.wanted_requests;
CREATE TRIGGER trg_wanted_requests_updated_at
  BEFORE UPDATE ON public.wanted_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_wanted_requests_status ON public.wanted_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wanted_requests_location ON public.wanted_requests USING GIST (location);

ALTER TABLE public.wanted_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Open wanted requests are publicly readable" ON public.wanted_requests;
CREATE POLICY "Open wanted requests are publicly readable"
  ON public.wanted_requests FOR SELECT
  USING (status = 'open' OR user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Active users create own wanted requests" ON public.wanted_requests;
CREATE POLICY "Active users create own wanted requests"
  ON public.wanted_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.is_active_user());

DROP POLICY IF EXISTS "Owners or admins update wanted requests" ON public.wanted_requests;
CREATE POLICY "Owners or admins update wanted requests"
  ON public.wanted_requests FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Owners or admins delete wanted requests" ON public.wanted_requests;
CREATE POLICY "Owners or admins delete wanted requests"
  ON public.wanted_requests FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- 3. Global User Blocks
CREATE TABLE IF NOT EXISTS public.blocks (
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT chk_block_self CHECK (blocker_id <> blocked_id)
);

ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own blocks" ON public.blocks;
CREATE POLICY "Users manage own blocks"
  ON public.blocks FOR ALL
  USING (auth.uid() = blocker_id)
  WITH CHECK (auth.uid() = blocker_id);

-- 4. Update search_nearby_listings RPC to return category, language, swap_preferences, pickup_delivery
DROP FUNCTION IF EXISTS public.search_nearby_listings(
  double precision,
  double precision,
  double precision,
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer,
  integer
);

CREATE OR REPLACE FUNCTION public.search_nearby_listings(
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_radius_km double precision DEFAULT 15,
  p_query text DEFAULT NULL,
  p_listing_type text DEFAULT NULL,
  p_class_grade text DEFAULT NULL,
  p_board text DEFAULT NULL,
  p_condition text DEFAULT NULL,
  p_max_price integer DEFAULT NULL,
  p_sort text DEFAULT 'nearest',
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0,
  p_category text DEFAULT NULL,
  p_language text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_rating numeric,
  title text,
  author text,
  isbn text,
  edition text,
  category text,
  language text,
  class_grade text,
  board text,
  subject text,
  condition text,
  listing_type text,
  sale_price integer,
  rental_price integer,
  rental_period_days integer,
  deposit_amount integer,
  swap_preferences text,
  pickup_delivery text,
  pickup_area text,
  city text,
  lat double precision,
  lng double precision,
  distance_km double precision,
  primary_image_url text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH origin AS (
    SELECT CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL
        THEN extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography
      ELSE NULL
    END AS pt
  )
  SELECT
    l.id,
    l.owner_id,
    p.display_name AS owner_name,
    p.rating_avg AS owner_rating,
    l.title,
    l.author,
    l.isbn,
    l.edition,
    coalesce(l.category, l.subject) AS category,
    l.language,
    l.class_grade,
    l.board,
    l.subject,
    l.condition,
    l.listing_type,
    l.sale_price,
    l.rental_price,
    l.rental_period_days,
    l.deposit_amount,
    l.swap_preferences,
    l.pickup_delivery,
    l.pickup_area,
    l.city,
    extensions.ST_Y(l.location::extensions.geometry) AS lat,
    extensions.ST_X(l.location::extensions.geometry) AS lng,
    CASE
      WHEN o.pt IS NOT NULL
        THEN round((extensions.ST_Distance(l.location, o.pt) / 1000.0)::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km,
    (
      SELECT li.public_url
      FROM public.listing_images li
      WHERE li.listing_id = l.id
      ORDER BY li.sort_order ASC, li.created_at ASC
      LIMIT 1
    ) AS primary_image_url,
    l.created_at
  FROM public.listings l
  JOIN public.profiles p ON p.id = l.owner_id
  CROSS JOIN origin o
  WHERE l.status = 'active'
    AND l.moderation_state = 'approved'
    AND l.expires_at > now()
    AND p.is_suspended = false
    AND (
      o.pt IS NULL
      OR extensions.ST_DWithin(l.location, o.pt, greatest(p_radius_km, 0.25) * 1000.0)
    )
    AND (
      p_query IS NULL
      OR trim(p_query) = ''
      OR l.search_tsv @@ plainto_tsquery('english', trim(p_query))
      OR l.title ILIKE '%' || trim(p_query) || '%'
      OR coalesce(l.author, '') ILIKE '%' || trim(p_query) || '%'
      OR coalesce(l.isbn, '') ILIKE '%' || trim(p_query) || '%'
    )
    AND (
      p_listing_type IS NULL
      OR p_listing_type = 'all'
      OR l.listing_type = p_listing_type
      OR (p_listing_type IN ('sale', 'rent') AND l.listing_type = 'both')
    )
    AND (p_class_grade IS NULL OR l.class_grade = p_class_grade)
    AND (p_board IS NULL OR l.board = p_board)
    AND (p_category IS NULL OR coalesce(l.category, l.subject) = p_category)
    AND (p_language IS NULL OR l.language = p_language)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (
      p_max_price IS NULL
      OR l.listing_type = 'donate'
      OR coalesce(l.sale_price, l.rental_price, 0) <= p_max_price
    )
  ORDER BY
    CASE WHEN p_sort = 'nearest' AND o.pt IS NOT NULL THEN extensions.ST_Distance(l.location, o.pt) END ASC NULLS LAST,
    CASE WHEN p_sort = 'lowest_price' THEN coalesce(l.sale_price, l.rental_price, 0) END ASC NULLS LAST,
    CASE WHEN p_sort = 'highest_price' THEN coalesce(l.sale_price, l.rental_price, 0) END DESC NULLS LAST,
    l.created_at DESC
  LIMIT least(greatest(p_limit, 1), 50)
  OFFSET greatest(p_offset, 0);
$$;
-- BooksNearby Filter Refinement: allow filtering by subject alongside category
DROP FUNCTION IF EXISTS public.search_nearby_listings(
  double precision,
  double precision,
  double precision,
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer,
  integer,
  text,
  text
);

CREATE OR REPLACE FUNCTION public.search_nearby_listings(
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_radius_km double precision DEFAULT 15,
  p_query text DEFAULT NULL,
  p_listing_type text DEFAULT NULL,
  p_class_grade text DEFAULT NULL,
  p_board text DEFAULT NULL,
  p_condition text DEFAULT NULL,
  p_max_price integer DEFAULT NULL,
  p_sort text DEFAULT 'nearest',
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0,
  p_category text DEFAULT NULL,
  p_language text DEFAULT NULL,
  p_subject text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_rating numeric,
  title text,
  author text,
  isbn text,
  edition text,
  category text,
  language text,
  class_grade text,
  board text,
  subject text,
  condition text,
  listing_type text,
  sale_price integer,
  rental_price integer,
  rental_period_days integer,
  deposit_amount integer,
  swap_preferences text,
  pickup_delivery text,
  pickup_area text,
  city text,
  lat double precision,
  lng double precision,
  distance_km double precision,
  primary_image_url text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH origin AS (
    SELECT CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL
        THEN extensions.ST_SetSRID(extensions.ST_MakePoint(p_lng, p_lat), 4326)::extensions.geography
      ELSE NULL
    END AS pt
  )
  SELECT
    l.id,
    l.owner_id,
    p.display_name AS owner_name,
    p.rating_avg AS owner_rating,
    l.title,
    l.author,
    l.isbn,
    l.edition,
    coalesce(l.category, l.subject) AS category,
    l.language,
    l.class_grade,
    l.board,
    l.subject,
    l.condition,
    l.listing_type,
    l.sale_price,
    l.rental_price,
    l.rental_period_days,
    l.deposit_amount,
    l.swap_preferences,
    l.pickup_delivery,
    l.pickup_area,
    l.city,
    extensions.ST_Y(l.location::extensions.geometry) AS lat,
    extensions.ST_X(l.location::extensions.geometry) AS lng,
    CASE
      WHEN o.pt IS NOT NULL
        THEN round((extensions.ST_Distance(l.location, o.pt) / 1000.0)::numeric, 2)::double precision
      ELSE NULL
    END AS distance_km,
    (
      SELECT li.public_url
      FROM public.listing_images li
      WHERE li.listing_id = l.id
      ORDER BY li.sort_order ASC, li.created_at ASC
      LIMIT 1
    ) AS primary_image_url,
    l.created_at
  FROM public.listings l
  JOIN public.profiles p ON p.id = l.owner_id
  CROSS JOIN origin o
  WHERE l.status = 'active'
    AND l.moderation_state = 'approved'
    AND l.expires_at > now()
    AND p.is_suspended = false
    AND (
      o.pt IS NULL
      OR extensions.ST_DWithin(l.location, o.pt, greatest(p_radius_km, 0.25) * 1000.0)
    )
    AND (
      p_query IS NULL
      OR trim(p_query) = ''
      OR l.search_tsv @@ plainto_tsquery('english', trim(p_query))
      OR l.title ILIKE '%' || trim(p_query) || '%'
      OR coalesce(l.author, '') ILIKE '%' || trim(p_query) || '%'
      OR coalesce(l.isbn, '') ILIKE '%' || trim(p_query) || '%'
    )
    AND (
      p_listing_type IS NULL
      OR p_listing_type = 'all'
      OR l.listing_type = p_listing_type
      OR (p_listing_type IN ('sale', 'rent') AND l.listing_type = 'both')
    )
    AND (p_class_grade IS NULL OR l.class_grade = p_class_grade)
    AND (p_board IS NULL OR l.board = p_board)
    AND (p_category IS NULL OR coalesce(l.category, l.subject) = p_category)
    AND (p_subject IS NULL OR l.subject = p_subject)
    AND (p_language IS NULL OR l.language = p_language)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (
      p_max_price IS NULL
      OR l.listing_type = 'donate'
      OR coalesce(l.sale_price, l.rental_price, 0) <= p_max_price
    )
  ORDER BY
    CASE WHEN p_sort = 'nearest' AND o.pt IS NOT NULL THEN extensions.ST_Distance(l.location, o.pt) END ASC NULLS LAST,
    CASE WHEN p_sort = 'lowest_price' THEN coalesce(l.sale_price, l.rental_price, 0) END ASC NULLS LAST,
    CASE WHEN p_sort = 'highest_price' THEN coalesce(l.sale_price, l.rental_price, 0) END DESC NULLS LAST,
    l.created_at DESC
  LIMIT least(greatest(p_limit, 1), 50)
  OFFSET greatest(p_offset, 0);
$$;
-- Add view counter and real Trending RPC based on favorites + views + recency

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0);

CREATE OR REPLACE FUNCTION public.increment_listing_view(p_listing_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.listings
  SET views_count = views_count + 1
  WHERE id = p_listing_id AND status = 'active';
$$;

CREATE OR REPLACE FUNCTION public.get_trending_listings(p_limit integer DEFAULT 4)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  owner_name text,
  owner_rating numeric,
  title text,
  author text,
  isbn text,
  edition text,
  category text,
  language text,
  class_grade text,
  board text,
  subject text,
  condition text,
  listing_type text,
  sale_price integer,
  rental_price integer,
  rental_period_days integer,
  deposit_amount integer,
  swap_preferences text,
  pickup_delivery text,
  pickup_area text,
  city text,
  lat double precision,
  lng double precision,
  distance_km double precision,
  primary_image_url text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    l.id,
    l.owner_id,
    p.display_name AS owner_name,
    p.rating_avg AS owner_rating,
    l.title,
    l.author,
    l.isbn,
    l.edition,
    coalesce(l.category, l.subject) AS category,
    l.language,
    l.class_grade,
    l.board,
    l.subject,
    l.condition,
    l.listing_type,
    l.sale_price,
    l.rental_price,
    l.rental_period_days,
    l.deposit_amount,
    l.swap_preferences,
    l.pickup_delivery,
    l.pickup_area,
    l.city,
    extensions.ST_Y(l.location::extensions.geometry) AS lat,
    extensions.ST_X(l.location::extensions.geometry) AS lng,
    NULL::double precision AS distance_km,
    (
      SELECT li.public_url
      FROM public.listing_images li
      WHERE li.listing_id = l.id
      ORDER BY li.sort_order ASC, li.created_at ASC
      LIMIT 1
    ) AS primary_image_url,
    l.created_at
  FROM public.listings l
  JOIN public.profiles p ON p.id = l.owner_id
  LEFT JOIN (
    SELECT listing_id, count(*)::integer AS fav_count
    FROM public.favorites
    GROUP BY listing_id
  ) f ON f.listing_id = l.id
  WHERE l.status = 'active'
    AND l.moderation_state = 'approved'
    AND l.expires_at > now()
    AND p.is_suspended = false
  ORDER BY
    (coalesce(f.fav_count, 0) * 5 + l.views_count) DESC,
    l.created_at DESC
  LIMIT least(greatest(p_limit, 1), 12);
$$;
-- Seed broad book categories for all readers + academic levels
INSERT INTO public.categories (kind, name, slug, sort_order) VALUES
  -- Broad reader categories (stored as subjects/categories)
  ('subject', 'Fiction & Novels', 'cat-fiction', 1),
  ('subject', 'Non-Fiction & Self-Help', 'cat-nonfiction', 2),
  ('subject', 'Science & Technology', 'cat-scitech', 3),
  ('subject', 'Business, Finance & Startups', 'cat-business', 4),
  ('subject', 'Biography & History', 'cat-biography', 5),
  ('subject', 'Children & Young Adult', 'cat-children', 6),
  ('subject', 'Poetry & Classic Literature', 'cat-poetry', 7),
  ('subject', 'Comics, Manga & Graphic Novels', 'cat-comics', 8),
  ('subject', 'Academic & Exam Prep', 'cat-academic', 9),
  ('subject', 'Mathematics', 'sub-mathematics', 10),
  ('subject', 'Physics', 'sub-physics', 20),
  ('subject', 'Chemistry & Biology', 'sub-science', 30),
  ('subject', 'Computer Science & Programming', 'sub-cs', 40),

  -- Reader levels / audiences
  ('education_level', 'General Reader', 'level-general', 1),
  ('education_level', 'Children / Young Adult', 'level-kids', 5),
  ('education_level', 'Class 6-10 (School)', 'level-school', 10),
  ('education_level', 'Class 11-12 / Junior College', 'level-senior-school', 20),
  ('education_level', 'College / University', 'level-university', 30),
  ('education_level', 'Competitive Exams (JEE/NEET/UPSC/CAT)', 'level-competitive', 40),
  ('education_level', 'Professional / Reference', 'level-professional', 50),

  -- Editions / Curricula
  ('board', 'General / Trade Paperback', 'board-trade', 1),
  ('board', 'Hardcover / Collector Edition', 'board-hardcover', 5),
  ('board', 'CBSE / NCERT', 'board-cbse', 10),
  ('board', 'ICSE / ISC', 'board-icse', 20),
  ('board', 'State Board', 'board-state', 30),
  ('board', 'University / Technical', 'board-university', 50)
ON CONFLICT (slug) DO NOTHING;

-- Promote owner admin account if already registered
UPDATE public.profiles
SET role = 'admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE lower(email) = 'xyz733954@gmail.com'
);
