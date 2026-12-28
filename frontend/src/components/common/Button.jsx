import { forwardRef } from 'react';

const VARIANTS = {
  primary: 'bg-leather-600 text-ivory-50 hover:bg-leather-700 shadow-card',
  secondary: 'border border-beige-200 bg-ivory-50 text-espresso-900 hover:bg-beige-100',
  editorial: 'bg-espresso-900 text-ivory-50 hover:bg-leather-700 rounded-none tracking-wider uppercase text-xs',
  ghost: 'text-espresso-800 hover:bg-beige-100',
  danger: 'bg-pastel-terracotta text-ivory-50 hover:opacity-90',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3.5 text-sm',
};

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    isLoading = false,
    className = '',
    type = 'button',
    disabled,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {isLoading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
});

export default Button;
