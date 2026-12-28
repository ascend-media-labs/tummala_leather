import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  { label, error, helperText, leftIcon, className = '', id, ...props },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-espresso-700"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-espresso-700">{leftIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-ivory-50 py-2.5 text-sm text-espresso-900 placeholder:text-espresso-700/50 transition-colors focus:border-leather-500 focus:outline-none ${
            leftIcon ? 'pl-10 pr-4' : 'px-4'
          } ${error ? 'border-pastel-terracotta' : 'border-beige-200'} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-pastel-terracotta">{error}</p>}
      {!error && helperText && <p className="mt-1 text-xs text-espresso-700">{helperText}</p>}
    </div>
  );
});

export default Input;
