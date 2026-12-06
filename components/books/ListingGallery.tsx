'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ListingGalleryProps {
  title: string;
  images: { id: string; public_url: string }[];
  subtitle?: string | null;
}

export function ListingGallery({ title, images, subtitle }: ListingGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-sky-50 via-orange-50/50 to-amber-50/40 p-8 text-center">
        <BookOpen className="h-14 w-14 text-primary/70" />
        <p className="mt-3 text-sm font-semibold text-navy">{title}</p>
        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      </div>
    );
  }

  const current = images[activeIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.public_url}
          alt={title}
          className="aspect-[4/3] w-full object-contain bg-slate-50"
        />
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2.5">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`overflow-hidden rounded-xl border-2 transition-all ${
                idx === activeIndex ? 'border-primary' : 'border-border opacity-75 hover:opacity-100'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.public_url}
                alt={`${title} thumbnail ${idx + 1}`}
                className="aspect-[4/3] w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
