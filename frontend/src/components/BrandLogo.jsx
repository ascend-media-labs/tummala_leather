import { useContext } from 'react';
import { useStoreCopy, StorefrontContext } from '../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import logoSvg from '../assets/tummala-logo.svg';

/**
 * Tummala Group brand mark matching the official circular winged emblem.
 */
export default function BrandLogo({ to = '/', compact = false }) {
  const cms = useContext(StorefrontContext);
  const copy = useStoreCopy('BrandLogo');

  return (
    <Link
      to={to}
      className="inline-flex min-w-0 shrink-0 items-center gap-1.5 group focus-visible:rounded-lg sm:gap-2.5"
    >
      <img
        src={cms?.logo?.url || logoSvg}
        alt={copy.altTummalaGroup}
        className="h-7 w-7 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10"
      />
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="block truncate font-serif text-sm font-bold tracking-[0.08em] text-espresso-900 sm:text-xl sm:tracking-[0.14em]">
            {copy.tummala}
          </span>
          <span className="block truncate text-[7px] font-medium uppercase tracking-[0.1em] text-espresso-700 sm:text-[10px] sm:tracking-[0.2em]">
            {copy.leatherAtelier}
          </span>
        </div>
      )}
    </Link>
  );
}
