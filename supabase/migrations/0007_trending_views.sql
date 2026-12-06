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
