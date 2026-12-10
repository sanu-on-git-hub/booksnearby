'use client';

import { useEffect, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import type { GeocodePlace } from '@/app/api/geocode/route';

interface LocationSearchInputProps {
  onSelect: (place: GeocodePlace) => void;
  placeholder?: string;
  className?: string;
}

export function LocationSearchInput({
  onSelect,
  placeholder = 'Search any city, area, or PIN code (e.g. Indiranagar, 411001, Indore)...',
  className = '',
}: LocationSearchInputProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodePlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        const json = (await res.json()) as { places?: GeocodePlace[] };
        if (!cancelled) {
          setResults(json.places ?? []);
          setOpen(true);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (val.trim().length < 2) {
              setResults([]);
              setOpen(false);
            }
          }}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search neighborhood or city on map"
          className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-9 text-sm text-navy placeholder:text-muted focus:border-primary focus:outline-none"
        />
        {loading && <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-primary" />}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border border-border bg-surface py-1 shadow-lg">
          {results.map((place, idx) => (
            <li key={`${place.label}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  onSelect(place);
                  setQuery(place.label);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2.5 px-3.5 py-2 text-left text-xs transition-colors hover:bg-red-50/70"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                <span>
                  <span className="block font-semibold text-navy">{place.label}</span>
                  <span className="text-[11px] text-muted">
                    Area: {place.area} · City: {place.city}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
