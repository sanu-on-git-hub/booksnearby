import Link from 'next/link';

interface BrandLogoProps {
  className?: string;
  showTagline?: boolean;
  darkText?: boolean;
}

export function BrandLogo({
  className = '',
  showTagline = false,
  darkText = true,
}: BrandLogoProps) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 group ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icon-192.png"
        alt="BooksNearby logo"
        className="h-10 w-10 rounded-xl shadow-xs ring-1 ring-black/5 transition-transform group-hover:scale-105"
      />
      <span className="flex flex-col leading-none">
        <span
          className={`text-xl font-extrabold tracking-tight ${
            darkText ? 'text-navy' : 'text-white'
          }`}
        >
          Books<span className="text-primary">Nearby</span>
        </span>
        {showTagline && (
          <span className={`mt-0.5 text-[10px] font-medium ${darkText ? 'text-muted' : 'text-slate-300'}`}>
            Find · Buy · Sell · Rent · Exchange
          </span>
        )}
      </span>
    </Link>
  );
}
