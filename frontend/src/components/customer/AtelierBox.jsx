import { useId, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import './AtelierBox.css';

export default function AtelierBox({ brand, caption, replayLabel }) {
  const ref = useRef(null);
  const visible = useInView(ref, { once: true, amount: 0.45 });
  const reduced = useReducedMotion();
  const [run, replay] = useState(0);
  const id = useId();
  const paint = (name) => `url(#${id}-${name})`;
  const gradients = {
    leather: ['#915938', '#60351f', '#30160e'],
    lid: ['#b67847', '#7f4826', '#4d2515'],
    metal: ['#a56729', '#ffe6a0', '#bc803d', '#ffedb9', '#97612b'],
    tan: ['#efb36f', '#c27134', '#8c421d'],
    lining: ['#3c160c', '#8d4922', '#e8ac58'],
  };
  return (
    <div ref={ref} className="flex w-full min-w-0 items-center justify-center lg:col-span-3">
      <button
        className="atelier-box"
        type="button"
        aria-label={replayLabel}
        title={replayLabel}
        disabled={reduced}
        onClick={() => replay((n) => n + 1)}
      >
        <svg
          key={run}
          viewBox="0 0 280 240"
          aria-hidden="true"
          className={visible || reduced ? 'opened' : ''}
        >
          <defs>
            {Object.entries(gradients).map(([name, colors]) => (
              <linearGradient
                key={name}
                id={id + '-' + name}
                x2={name === 'metal' ? '100%' : '30%'}
                y2="100%"
              >
                {colors.map((color, i) => (
                  <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
                ))}
              </linearGradient>
            ))}
            <radialGradient id={id + '-light'}>
              <stop stopColor="#fff7c4" />
              <stop offset=".55" stopColor="#ffcb72" stopOpacity=".65" />
              <stop offset="1" stopColor="#ffbb50" stopOpacity="0" />
            </radialGradient>
            <clipPath id={id + '-opening'}>
              <path d="M0 0H280V102L228 143H52L0 102Z" />
            </clipPath>
            <clipPath id={id + '-front'}>
              <rect x="50" y="135" width="180" height="86" rx="12" />
            </clipPath>
            <linearGradient id={id + '-shine'}>
              <stop stopColor="white" stopOpacity="0" />
              <stop offset=".5" stopColor="#ffe6b5" stopOpacity=".32" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>
          <ellipse
            cx="140"
            cy="221"
            rx="91"
            ry="7"
            fill="#4d2919"
            opacity=".25"
            style={{ filter: 'blur(5px)' }}
          />
          <ellipse className="box-light" cx="140" cy="98" rx="136" ry="98" fill={paint('light')} />
          <g className="box-lid">
            <rect
              x="60"
              y="52"
              width="160"
              height="72"
              rx="13"
              fill={paint('leather')}
              stroke={paint('metal')}
              strokeWidth="2"
            />
            <rect
              x="66"
              y="58"
              width="148"
              height="62"
              rx="9"
              fill={paint('lining')}
              stroke="#e8b579"
              strokeDasharray="2 2"
            />
            <path d="M69 88H211M104 60V118M176 60V118" stroke="#391807" opacity=".4" />
          </g>
          <path
            d="M50 137L61 115H219L230 137Z"
            fill="#32170b"
            stroke={paint('metal')}
            strokeWidth="3"
          />
          <g clipPath={paint('opening')}>
            <g className="box-wallet">
              <g transform="rotate(-26 81 99)">
                <rect x="46" y="72" width="71" height="59" rx="7" fill="#261510" stroke="#b88c62" />
                <rect
                  x="51"
                  y="77"
                  width="61"
                  height="49"
                  rx="5"
                  fill="#49271b"
                  stroke="#d19c65"
                  strokeDasharray="2 2"
                />
                <path d="M52 86H102M52 93H102" stroke="#170b05" strokeWidth="2" />
                <rect x="50" y="81" width="48" height="7" rx="2" fill={paint('metal')} />
                <path
                  d="M47 95H115V123Q115 129 108 129H53Q47 129 47 123Z"
                  fill={paint('leather')}
                />
                <circle cx="62" cy="105" r="3" fill={paint('metal')} />
              </g>
            </g>
            <g className="box-tag">
              <g transform="rotate(24 204 100)">
                <path
                  d="M196 75C172 25 231 24 210 75"
                  fill="none"
                  stroke="#66341b"
                  strokeWidth="6"
                />
                <path
                  d="M196 75C172 25 231 24 210 75"
                  fill="none"
                  stroke="#d69f60"
                  strokeWidth="2"
                />
                <path
                  d="M177 80L191 65H214L228 80V143H177Z"
                  fill={paint('lid')}
                  stroke="#3a1d0d"
                  strokeWidth="2"
                />
                <path
                  d="M181 82L193 69H212L224 82V137H181Z"
                  fill="none"
                  stroke="#f5c788"
                  strokeDasharray="2 2"
                />
                <circle
                  cx="203"
                  cy="77"
                  r="4"
                  stroke={paint('metal')}
                  strokeWidth="3"
                  fill="#35190e"
                />
                <rect x="189" y="89" width="27" height="30" rx="3" fill="#f9e6c5" />
                <path d="M194 97H211M194 103H208M194 109H205" stroke="#93603d" />
              </g>
            </g>
            <g className="box-bag">
              <path
                d="M117 71V54C117 16 163 16 163 54V71"
                stroke="#683114"
                strokeWidth="9"
                fill="none"
              />
              <path
                d="M117 71V54C117 16 163 16 163 54V71"
                stroke="#d58c46"
                strokeWidth="4"
                fill="none"
              />
              <path
                d="M99 69Q100 61 109 61H171Q180 61 181 69L190 135H90Z"
                fill={paint('tan')}
                stroke="#753410"
                strokeWidth="2"
              />
              <path d="M97 75L183 75L184 93Q140 118 96 93Z" fill="#763311" />
              <path
                d="M98 70Q99 63 107 63H173Q181 63 182 70L184 90Q140 115 96 90Z"
                fill={paint('tan')}
                stroke="#914619"
              />
              <path
                d="M102 68H178L180 88Q140 109 100 88Z"
                stroke="#ffe2aa"
                strokeDasharray="2 2"
                fill="none"
              />
              {[112, 158].map((x) => (
                <rect key={x} x={x} y="57" width="10" height="10" rx="2" fill={paint('metal')} />
              ))}
              <rect
                x="130"
                y="91"
                width="20"
                height="15"
                rx="3"
                fill={paint('metal')}
                stroke="#93501e"
              />
              <rect x="134" y="97" width="12" height="3" rx="1" fill="#6c3613" />
            </g>
          </g>
          <g className="box-cover">
            <rect
              x="49"
              y="99"
              width="182"
              height="39"
              rx="10"
              fill={paint('lid')}
              stroke={paint('metal')}
              strokeWidth="2"
            />
            <rect x="110" y="111" width="60" height="6" rx="3" fill={paint('metal')} />
          </g>
          <rect
            x="49"
            y="133"
            width="182"
            height="89"
            rx="12"
            fill={paint('leather')}
            stroke={paint('metal')}
            strokeWidth="2"
          />
          <rect
            x="56"
            y="140"
            width="168"
            height="75"
            rx="8"
            fill="none"
            stroke="#cf9863"
            strokeDasharray="2 3"
          />
          <path d="M50 137H230" stroke={paint('metal')} strokeWidth="4" />
          {[69, 192].map((x) => (
            <g key={x}>
              <rect x={x} y="133" width="19" height="87" fill="#361708" opacity=".6" />
              <rect x={x + 1} y="131" width="17" height="23" rx="4" fill={paint('metal')} />
              <circle cx={x + 9.5} cy="146" r="2.5" fill="#552d15" />
            </g>
          ))}
          <g clipPath={paint('front')}>
            <foreignObject x="89" y="140" width="102" height="75">
              <div className="flex h-full flex-col items-center justify-center text-center uppercase text-[#ffe1a7]">
                <span className="font-serif text-xs font-semibold tracking-[.16em]">{brand}</span>
                <span className="mt-1 text-[8px] font-medium tracking-[.21em]">{caption}</span>
              </div>
            </foreignObject>
            <path className="box-shine" d="M-50 135H15L-20 225H-85Z" fill={paint('shine')} />
          </g>
          {[
            [37, 65, 1],
            [81, 29, 0.65],
            [178, 17, 0.7],
            [244, 48, 1],
            [253, 114, 0.6],
            [25, 122, 0.6],
            [98, 55, 0.45],
            [182, 74, 0.5],
          ].map(([x, y, k], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
              <path
                className="box-spark"
                style={{ animationDelay: 0.62 + i * 0.1 + 's' }}
                d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12"
                fill="#d39436"
              />
            </g>
          ))}
        </svg>
      </button>
    </div>
  );
}
