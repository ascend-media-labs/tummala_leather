import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

const SelectDropdown = forwardRef(function SelectDropdown(
  { label, options = [], error, placeholder, className = '', id, ...props },
  ref
) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-espresso-700"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error)}
          className={`w-full appearance-none rounded-xl border bg-ivory-50 py-2.5 pl-4 pr-10 text-sm text-espresso-900 transition-colors focus:border-leather-500 focus:outline-none ${
            error ? 'border-pastel-terracotta' : 'border-beige-200'
          } ${className}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-700" />
      </div>
      {error && <p className="mt-1 text-xs text-pastel-terracotta">{error}</p>}
    </div>
  );
});

export default SelectDropdown;
