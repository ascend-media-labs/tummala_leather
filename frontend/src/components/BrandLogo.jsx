import { Link } from 'react-router-dom';
import logoSvg from '../assets/tummala-logo.svg';

/**
 * Tummala Group brand mark matching the official circular winged emblem.
 */
export default function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-2 group focus-visible:rounded-lg sm:gap-2.5">
      <img
        src={logoSvg}
        alt="Tummala Group"
        className="h-8 w-8 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10"
      />
      {!compact && (
        <div className="leading-tight">
          <span className="block font-serif text-base font-bold tracking-[0.1em] text-espresso-900 sm:text-xl sm:tracking-[0.14em]">
            TUMMALA
          </span>
          <span className="block text-[8px] font-medium uppercase tracking-[0.14em] text-espresso-700 sm:text-[10px] sm:tracking-[0.2em]">
            Leather Atelier
          </span>
        </div>
      )}
    </Link>
  );
}
