import { useId } from 'react';

/**
 * Stitched 3D cognac leather SVG icons matching Tummala Leather Atelier's aesthetic.
 */
export default function LeatherIcon({ name, className = 'h-5 w-5', ...props }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `leather-grad-${uid}`;
  const darkGradId = `leather-dark-${uid}`;
  const leafGradId = `leather-leaf-${uid}`;
  const brassId = `leather-brass-${uid}`;

  const defs = (
    <defs>
      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#C87D4B" />
        <stop offset="55%" stopColor="#9A5226" />
        <stop offset="100%" stopColor="#6B3312" />
      </linearGradient>
      <linearGradient id={darkGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8A4820" />
        <stop offset="100%" stopColor="#4F240B" />
      </linearGradient>
      <linearGradient id={leafGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#B8A94B" />
        <stop offset="100%" stopColor="#7A6D22" />
      </linearGradient>
      <linearGradient id={brassId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F5D38A" />
        <stop offset="100%" stopColor="#C28B32" />
      </linearGradient>
    </defs>
  );

  const stitchProps = {
    fill: 'none',
    stroke: '#F7E7D4',
    strokeWidth: 0.9,
    strokeDasharray: '1.8 1.5',
    strokeLinecap: 'round',
  };

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {defs}
      {name === 'search' && (
        <g>
          <path
            d="M20.5 20.5L27 27"
            stroke={`url(#${darkGradId})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="13.5" cy="13.5" r="8.5" fill={`url(#${gradId})`} stroke="#4F240B" strokeWidth="1" />
          <circle cx="13.5" cy="13.5" r="5" fill="#FBF5EE" stroke="#6B3312" strokeWidth="0.8" />
          <circle cx="13.5" cy="13.5" r="6.8" {...stitchProps} />
        </g>
      )}

      {name === 'wishlist' && (
        <g>
          <path
            d="M16 27.5C16 27.5 4.5 20.4 4.5 11.8C4.5 7.9 7.5 5 11.2 5C13.4 5 15.1 6.1 16 7.6C16.9 6.1 18.6 5 20.8 5C24.5 5 27.5 7.9 27.5 11.8C27.5 20.4 16 27.5 16 27.5Z"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <path
            d="M16 25.2C16 25.2 6.5 19.2 6.5 11.9C6.5 9 8.7 6.9 11.3 6.9C13.2 6.9 14.9 8.1 16 9.8C17.1 8.1 18.8 6.9 20.7 6.9C23.3 6.9 25.5 9 25.5 11.9C25.5 19.2 16 25.2 16 25.2Z"
            {...stitchProps}
          />
        </g>
      )}

      {name === 'wishlist-outline' && (
        <g>
          <path
            d="M16 27.5C16 27.5 4.5 20.4 4.5 11.8C4.5 7.9 7.5 5 11.2 5C13.4 5 15.1 6.1 16 7.6C16.9 6.1 18.6 5 20.8 5C24.5 5 27.5 7.9 27.5 11.8C27.5 20.4 16 27.5 16 27.5Z"
            fill="#F7EDE2"
            stroke="#8A4820"
            strokeWidth="1.35"
          />
          <path
            d="M16 25.2C16 25.2 6.5 19.2 6.5 11.9C6.5 9 8.7 6.9 11.3 6.9C13.2 6.9 14.9 8.1 16 9.8C17.1 8.1 18.8 6.9 20.7 6.9C23.3 6.9 25.5 9 25.5 11.9C25.5 19.2 16 25.2 16 25.2Z"
            fill="none"
            stroke="#B67649"
            strokeWidth="0.9"
            strokeDasharray="1.8 1.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {name === 'account' && (
        <g>
          <circle cx="16" cy="10.2" r="5.2" fill={`url(#${gradId})`} stroke="#4F240B" strokeWidth="1" />
          <circle cx="16" cy="10.2" r="3.6" {...stitchProps} />
          <path
            d="M6 26.5C6 21.3 10.5 17.5 16 17.5C21.5 17.5 26 21.3 26 26.5C26 27.3 25.3 28 24.5 28H7.5C6.7 28 6 27.3 6 26.5Z"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <path
            d="M8.2 26C8.5 22.2 11.9 19.4 16 19.4C20.1 19.4 23.5 22.2 23.8 26"
            {...stitchProps}
          />
        </g>
      )}

      {name === 'cart' && (
        <g>
          <path
            d="M4.5 7.5H8.2L10.8 20.5H24.2"
            stroke={`url(#${darkGradId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9 10.5H27.2L24.8 19.8C24.5 20.8 23.6 21.5 22.5 21.5H11L9 10.5Z"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M11 12.2H25L23.2 19.6H12.4L11 12.2Z"
            {...stitchProps}
          />
          <circle cx="12.5" cy="25.5" r="2.7" fill={`url(#${darkGradId})`} stroke="#4F240B" strokeWidth="0.9" />
          <circle cx="12.5" cy="25.5" r="1.1" fill="#F7E7D4" />
          <circle cx="22.8" cy="25.5" r="2.7" fill={`url(#${darkGradId})`} stroke="#4F240B" strokeWidth="0.9" />
          <circle cx="22.8" cy="25.5" r="1.1" fill="#F7E7D4" />
        </g>
      )}

      {name === 'hide' && (
        <g>
          <path
            d="M8.5 5.5C11.5 7.2 20.5 7.2 23.5 5.5L26.5 9.2L24.2 14.5L26.8 21.8L22.5 26.5C19.5 24.5 12.5 24.5 9.5 26.5L5.2 21.8L7.8 14.5L5.5 9.2L8.5 5.5Z"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M9.7 7.8C12.5 9.1 19.5 9.1 22.3 7.8L24.3 10.2L22.2 14.8L24.4 20.9L21.5 24C18.7 22.4 13.3 22.4 10.5 24L7.6 20.9L9.8 14.8L7.7 10.2L9.7 7.8Z"
            {...stitchProps}
          />
        </g>
      )}

      {name === 'stitch' && (
        <g>
          <rect
            x="4.5"
            y="8.5"
            width="23"
            height="15"
            rx="3.5"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <rect x="6.5" y="10.5" width="19" height="11" rx="2" {...stitchProps} />
          <path
            d="M11 16H21"
            stroke="#F7E7D4"
            strokeWidth="1.3"
            strokeDasharray="2.5 2"
            strokeLinecap="round"
          />
          <path
            d="M23.5 5.5L17.5 13.5"
            stroke={`url(#${brassId})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      )}

      {name === 'shield' && (
        <g>
          <path
            d="M16 4L26 7.8V15.4C26 21.8 21.6 26.5 16 28.2C10.4 26.5 6 21.8 6 15.4V7.8L16 4Z"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <path
            d="M16 6.2L24 9.3V15.3C24 20.5 20.4 24.4 16 25.9C11.6 24.4 8 20.5 8 15.3V9.3L16 6.2Z"
            {...stitchProps}
          />
          <path
            d="M11.8 16L14.8 19L20.5 13"
            stroke="#FAF0E4"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'leaf' && (
        <g>
          <path
            d="M15.5 26.5C15.5 26.5 5.5 22.5 5.5 12.5C5.5 8 9 5.5 13.5 5.5C16.5 9.5 16.5 17 15.5 26.5Z"
            fill={`url(#${leafGradId})`}
            stroke="#4C4312"
            strokeWidth="1"
          />
          <path
            d="M16.5 26.5C16.5 26.5 26.5 22.5 26.5 13.5C26.5 9.5 23.2 7 19 7C16.2 10.8 16.2 18 16.5 26.5Z"
            fill={`url(#${leafGradId})`}
            stroke="#4C4312"
            strokeWidth="1"
          />
          <path d="M16 27V13" stroke="#F7E7D4" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}

      {name === 'truck' && (
        <g>
          <rect
            x="4"
            y="8.5"
            width="15.5"
            height="13.5"
            rx="2.5"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <rect x="5.8" y="10.3" width="11.9" height="9.9" rx="1.2" {...stitchProps} />
          <path
            d="M19.5 12.5H24.6L28 16.5V22H19.5V12.5Z"
            fill={`url(#${darkGradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <rect x="21.2" y="14.2" width="4" height="3.2" rx="0.6" fill="#FBF5EE" />
          <circle cx="9.5" cy="23.8" r="2.6" fill={`url(#${darkGradId})`} stroke="#F7E7D4" strokeWidth="0.9" />
          <circle cx="23.5" cy="23.8" r="2.6" fill={`url(#${darkGradId})`} stroke="#F7E7D4" strokeWidth="0.9" />
        </g>
      )}

      {name === 'returns' && (
        <g>
          <path
            d="M25.5 13.5C24.4 9.2 20.5 6 16 6C11.9 6 8.5 8.5 7 12"
            stroke={`url(#${gradId})`}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M6.5 18.5C7.6 22.8 11.5 26 16 26C20.1 26 23.5 23.5 25 20"
            stroke={`url(#${gradId})`}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <rect
            x="10.5"
            y="10.5"
            width="11"
            height="11"
            rx="2"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <path d="M12.2 12.2H19.8V19.8H12.2Z" {...stitchProps} />
          <path d="M14.5 10.5V15H17.5V10.5" fill="#F7E7D4" opacity="0.85" />
        </g>
      )}

      {name === 'phone' && (
        <g>
          <path
            d="M8.8 5.8L12.2 5.2C13 5.1 13.7 5.6 14 6.4L15.1 9.6C15.3 10.3 15.1 11.1 14.5 11.6L12.7 13.1C14.1 15.9 16.3 18.1 19.1 19.5L20.6 17.7C21.1 17.1 21.9 16.9 22.6 17.1L25.8 18.2C26.6 18.5 27.1 19.2 27 20L26.4 23.4C26.2 24.7 25 25.7 23.6 25.6C13.6 25.1 6.9 18.4 6.4 8.4C6.3 7 7.3 5.9 8.8 5.8Z"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <path
            d="M10.4 7.8C10.9 15.5 16.5 21.1 24.2 21.6"
            {...stitchProps}
          />
        </g>
      )}

      {name === 'mail' && (
        <g>
          <rect
            x="4.5"
            y="7.5"
            width="23"
            height="17"
            rx="3"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <rect x="6.5" y="9.5" width="19" height="13" rx="1.6" {...stitchProps} />
          <path
            d="M5.8 9.2L16 16.8L26.2 9.2"
            stroke="#F7E7D4"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {name === 'card' && (
        <g>
          <rect
            x="4"
            y="7.5"
            width="24"
            height="17"
            rx="3"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <rect x="5.8" y="9.3" width="20.4" height="13.4" rx="1.8" {...stitchProps} />
          <rect x="4" y="11.5" width="24" height="3.2" fill={`url(#${darkGradId})`} />
          <rect
            x="7.5"
            y="17"
            width="5.5"
            height="4"
            rx="0.9"
            fill={`url(#${brassId})`}
            stroke="#4F240B"
            strokeWidth="0.6"
          />
          <path d="M16 19.2H24" stroke="#F7E7D4" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {name === 'cod' && (
        <g>
          <rect
            x="4.5"
            y="7.5"
            width="21"
            height="17"
            rx="3"
            fill={`url(#${gradId})`}
            stroke="#4F240B"
            strokeWidth="1"
          />
          <rect x="6.5" y="9.5" width="17" height="13" rx="1.6" {...stitchProps} />
          <rect
            x="19"
            y="13"
            width="8.5"
            height="6"
            rx="2"
            fill={`url(#${darkGradId})`}
            stroke="#4F240B"
            strokeWidth="0.9"
          />
          <circle cx="22.8" cy="16" r="1.5" fill={`url(#${brassId})`} />
          <path
            d="M10.5 13H15.5M10.5 15.5H15M11.5 13C13.2 13 14.2 13.8 14.2 15C14.2 16.2 13.2 17 11.5 17L15 20.2"
            stroke="#F7E7D4"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}
