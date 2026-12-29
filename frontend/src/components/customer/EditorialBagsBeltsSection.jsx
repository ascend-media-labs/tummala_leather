import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

const EDITORIAL_COLLECTIONS = [
  {
    id: 'handbags',
    label: 'Shoulder & Tote Bags',
    count: 13,
    to: '/shop?category=leather-bags',
    image: '/images/hero/handbag.jpg',
    caption: 'Structured cognac & pastel totes with solid brass clasps',
  },
  {
    id: 'belts',
    label: 'Artisanal Leather Belts',
    count: 24,
    to: '/shop?category=leather-belts',
    image: '/images/hero/editorial-belt.jpg',
    caption: 'Single-piece full-grain straps with brushed antique buckles',
  },
  {
    id: 'laptop-bags',
    label: 'Laptop & Work Bags',
    count: 16,
    to: '/shop?q=laptop',
    image: '/images/hero/laptop-bag.jpg',
    caption: 'Tailored workday briefcases & cushioned 16" sleeves',
  },
  {
    id: 'travel-backpacks',
    label: 'Backpacks & Weekenders',
    count: 18,
    to: '/shop?q=backpack',
    image: '/images/hero/editorial-backpack.jpg',
    caption: 'Cabin-ready leather duffels & sculpted city rucksacks',
  },
];

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹1,999';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function EditorialBagsBeltsSection({ products = [] }) {
  const prefersReduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const active = EDITORIAL_COLLECTIONS[activeIdx] || EDITORIAL_COLLECTIONS[0];

  const spotlightProduct = useMemo(() => {
    const beltOrBag = products.find((p) =>
      /belt|bag|tote/i.test(`${p?.name || ''} ${p?.slug || ''}`)
    );
    return beltOrBag || products[0] || null;
  }, [products]);

  const spotlightTitle = (
    spotlightProduct?.name?.replace('[DEV SAMPLE] ', '') || 'COGNAC HERITAGE DRESS BELT'
  ).toUpperCase();
  const spotlightPrice = formatInr(spotlightProduct?.variants?.[0]?.sellingPricePaise ?? 199900);
  const spotlightImage = spotlightProduct
    ? resolveLeatherImage(spotlightProduct)
    : '/images/hero/handbag-open.jpg';
  const spotlightLink = spotlightProduct?.slug
    ? `/product/${spotlightProduct.slug}`
    : '/shop?category=leather-belts';

  return (
    <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="overflow-hidden border border-beige-200 bg-ivory-50">
        {/* 1. Top Minimalist Editorial Banner (inspired by clean studio look with handbag on right) */}
        <div className="relative grid min-h-[280px] items-center gap-6 overflow-hidden border-b border-beige-200 bg-[#FAF9F7] px-6 py-8 sm:min-h-[320px] sm:px-12 lg:grid-cols-12">
          <div className="relative z-10 text-left lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-espresso-700">
              Tummala Atelier — Minimalistic Leather Goods
            </p>
            <h2 className="mt-3 font-sans text-4xl font-light uppercase leading-[1.06] tracking-tight text-espresso-900 sm:text-5xl">
              The Elements
              <span className="block">of Style</span>
            </h2>
            <Link
              to="/shop?category=leather-bags"
              className="mt-6 inline-block border-b border-espresso-900 pb-0.5 text-xs font-medium uppercase tracking-[0.18em] text-espresso-900 transition-colors hover:border-leather-600 hover:text-leather-600"
            >
              Explore
            </Link>
          </div>
          <div className="flex items-center justify-center lg:col-span-6 lg:justify-end">
            <img
              src="/images/hero/handbag.jpg"
              alt="Tummala Atelier Handcrafted Leather Handbag"
              className="h-56 w-56 object-contain mix-blend-multiply sm:h-64 sm:w-64 lg:h-72 lg:w-72"
            />
          </div>
        </div>

        {/* 2. Interactive Collection Index + Portrait Preview */}
        <div className="grid items-center gap-6 px-6 py-6 sm:px-12 lg:grid-cols-12 lg:py-8">
          <div className="space-y-5 lg:col-span-6">
            {EDITORIAL_COLLECTIONS.map((item, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  className="group flex items-start gap-2 transition-colors"
                >
                  <span
                    className={`font-serif text-3xl font-light tracking-tight transition-colors sm:text-4xl ${
                      isSelected
                        ? 'text-espresso-900'
                        : 'text-espresso-700/45 group-hover:text-espresso-900'
                    }`}
                  >
                    {item.label}
                  </span>
                  <sup
                    className={`mt-2 text-xs font-medium transition-colors ${
                      isSelected ? 'text-leather-600' : 'text-espresso-700/40'
                    }`}
                  >
                    {item.count}
                  </sup>
                </Link>
              );
            })}
          </div>

          <div className="flex justify-center lg:col-span-6 lg:justify-end">
            <Link
              to={active.to}
              className="group relative block w-full max-w-[380px] overflow-hidden bg-ivory-50"
            >
              <div className="aspect-[4/5] w-full overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={active.id}
                    src={active.image}
                    alt={active.label}
                    initial={prefersReduced ? false : { opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="h-full w-full object-contain p-6 transition-transform duration-500 group-hover:scale-105"
                  />
                </AnimatePresence>
              </div>
              <div className="border-t border-beige-200/80 bg-ivory-50/90 px-4 py-3 text-xs text-espresso-700">
                {active.caption}
              </div>
            </Link>
          </div>
        </div>

        {/* 3. Bottom 2-Column Belt & Bag Spotlight */}
        <div className="grid border-t border-beige-200 lg:grid-cols-2">
          {/* Left: Artisanal Belt Showcase */}
          <Link
            to="/shop?category=leather-belts"
            className="group relative flex min-h-[320px] items-center justify-center overflow-hidden bg-[#F4F3F1] p-8 sm:min-h-[380px]"
          >
            <img
              src="/images/hero/editorial-belt.jpg"
              alt="Tummala Leather Belts"
              className="h-64 w-64 object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105 sm:h-72 sm:w-72"
            />
            <span className="absolute bottom-5 left-6 text-[11px] font-medium uppercase tracking-[0.2em] text-espresso-900">
              Artisanal Belts →
            </span>
          </Link>

          {/* Right: Minimalist Piece Card (Title top-left, Price top-right) */}
          <Link
            to={spotlightLink}
            className="group relative flex min-h-[320px] flex-col justify-between border-t border-beige-200 bg-ivory-50 p-6 sm:min-h-[380px] sm:p-8 lg:border-l lg:border-t-0"
          >
            <div className="flex items-start justify-between gap-4 text-[11px] font-medium uppercase tracking-[0.16em] text-espresso-800">
              <span className="max-w-[70%] truncate">{spotlightTitle}</span>
              <span className="shrink-0 font-semibold text-espresso-900">{spotlightPrice}</span>
            </div>
            <div className="my-auto flex items-center justify-center py-4">
              <img
                src={spotlightImage}
                alt={spotlightTitle}
                className="h-56 w-56 object-contain transition-transform duration-500 group-hover:scale-105 sm:h-64 sm:w-64"
              />
            </div>
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-leather-600 group-hover:underline">
              View Piece
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
