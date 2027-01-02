import { useRef } from 'react';
import { useInView } from 'framer-motion';
import { Check } from 'lucide-react';
import './OrderProgress.css';

function DeliveryTruck() {
  return (
    <svg className="delivery-truck" viewBox="0 0 72 44" fill="none">
      <ellipse cx="38" cy="41" rx="31" ry="2" fill="#392318" opacity=".14" />
      <g className="truck-body">
        <path d="M43 14h11q3 0 5 3l7 10v8H43z" fill="#482d20" />
        <path d="M50 17h5l6 9H50z" fill="#d5ecea" />
        <path d="M63 29h4v3h-4z" fill="#ffd78d" />
        <rect x="8" y="6" width="38" height="28" rx="4" fill="#a45b31" />
        <path d="M9 27 45 12v20H9z" fill="#8a4820" />
        <path d="m21 17 6-3 6 3v6l-6 3-6-3zM21 17l6 3 6-3m-6 3v6" stroke="#fff2dc" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="6" y="32" width="63" height="4" rx="2" fill="#30221c" />
      </g>
      {[19, 55].map((x) => (
        <g key={x} transform={`translate(${x} 35)`}>
          <circle r="6.5" fill="#241b17" stroke="#fffaf1" />
          <circle r="3.4" fill="#eedac0" />
          <path className="truck-spokes" d="M-3 0H3M0-3V3" stroke="#79523b" strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}

export default function OrderProgress({ title, steps, activeStep }) {
  const section = useRef(null);
  const visible = useInView(section, { once: true, amount: 0.3 });
  const progress = Math.max(0, activeStep) / (steps.length - 1);

  return (
    <section ref={section} className="py-4 sm:px-6" aria-label={title}>
      <h2 className="text-base font-semibold text-espresso-900">{title}</h2>
      <div
        key={activeStep}
        className="order-route"
        data-moving={visible && activeStep >= 0}
        style={{ '--progress': progress, '--duration': `${0.95 + progress * 1.4}s` }}
      >
        <div className="order-road" aria-hidden="true">
          <div className="order-road-fill" />
          {activeStep >= 0 && (
            <div className="truck-position">
              <DeliveryTruck />
            </div>
          )}
        </div>
        <ol className="relative grid grid-cols-4">
          {steps.map(({ key, label }, index) => (
            <li
              key={key}
              aria-current={index === activeStep ? 'step' : undefined}
              className="flex min-w-0 flex-col items-center gap-2 text-center"
            >
              <span
                aria-hidden="true"
                className={`grid size-6 place-items-center rounded-full text-xs font-semibold ${
                  index <= activeStep
                    ? 'bg-leather-600 text-white'
                    : 'border border-beige-300 bg-white text-espresso-600'
                } ${index === activeStep ? 'ring-4 ring-leather-600/15' : ''}`}
              >
                {index < activeStep ? <Check size={14} strokeWidth={3} /> : index + 1}
              </span>
              <span className={`text-[11px] [overflow-wrap:anywhere] sm:text-sm ${
                index === activeStep ? 'font-semibold text-leather-600' : 'text-espresso-700'
              }`}>
                {label}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
