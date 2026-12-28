import { Link } from 'react-router-dom';
import logoSvg from '../assets/tummala-logo.svg';

/**
 * Tummala Group brand mark matching the official circular winged emblem.
 */
export default function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus-visible:rounded-lg">
      <img
        src={logoSvg}
        alt="Tummala Group"
        className="h-10 w-10 object-contain transition-transform duration-200 group-hover:scale-105"
      />
      {!compact && (
        <div className="leading-tight">
          <span className="block font-serif text-xl font-bold tracking-[0.14em] text-espresso-900">
            TUMMALA
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-espresso-700">
            Leather Atelier
          </span>
        </div>
      )}
    </Link>
  );
}
