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
      OR extensions.ST_DWithin(l.location, o.pt, greatest(p_radius_km, 1) * 1000.0)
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
