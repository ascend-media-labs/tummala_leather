export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-beige-200/90 bg-ivory-50 shadow-soft transition-shadow ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

const BADGE_VARIANTS = {
  default: 'bg-beige-100 text-espresso-800 border-beige-200',
  tan: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-100 text-leather-700 border-rose-300/70',
  sage: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  espresso: 'bg-espresso-900 text-ivory-50 border-espresso-900',
  danger: 'bg-red-50 text-red-700 border-red-200',
};

export function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
