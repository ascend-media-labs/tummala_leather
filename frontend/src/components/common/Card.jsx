export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-beige-200 bg-ivory-50 shadow-soft ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

const BADGE_VARIANTS = {
  default: 'bg-beige-100 text-espresso-800 border-beige-200',
  tan: 'bg-leather-500/15 text-leather-700 border-leather-400/30',
  rose: 'bg-rose-100 text-leather-700 border-rose-300/60',
  sage: 'bg-pastel-sage/15 text-pastel-sage border-pastel-sage/30',
  espresso: 'bg-espresso-900 text-ivory-50 border-espresso-900',
  danger: 'bg-pastel-terracotta/15 text-pastel-terracotta border-pastel-terracotta/30',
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
