'use client';

import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT_ID } from '@/lib/config/site';

interface AdSlotProps {
  slot: string;
  format?: 'auto' | 'rectangle' | 'horizontal';
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Google AdSense display unit.
 * Renders nothing unless both NEXT_PUBLIC_ADSENSE_CLIENT_ID and a valid slot ID
 * are configured, keeping the layout clean before AdSense activation.
 */
export function AdSlot({ slot, format = 'auto', className = '' }: AdSlotProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || !slot || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push failures when blocked by user extensions
    }
  }, [slot]);

  if (!ADSENSE_CLIENT_ID || !slot) {
    return null;
  }

  return (
    <aside aria-label="Advertisement" className={`my-6 overflow-hidden text-center ${className}`}>
      <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted">
        Sponsored
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
