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
      OR extensions.ST_DWithin(l.location, o.pt, greatest(p_radius_km, 1) * 1000.0)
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
