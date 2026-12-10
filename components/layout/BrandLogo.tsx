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
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
          darkText
            ? 'bg-red-50/80 p-1 ring-1 ring-red-200/70'
            : 'bg-white p-1 shadow-xs'
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand-logo.png?v=3"
          alt="BooksNearbyMe logo"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-xl font-extrabold tracking-tight ${
            darkText ? 'text-navy' : 'text-white'
          }`}
        >
          Books<span className="text-primary">NearbyMe</span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 text-[10px] font-medium ${
              darkText ? 'text-muted' : 'text-slate-300'
            }`}
          >
            Find · Buy · Sell · Rent · Exchange
          </span>
        )}
      </span>
    </Link>
  );
}
