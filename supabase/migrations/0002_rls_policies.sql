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
