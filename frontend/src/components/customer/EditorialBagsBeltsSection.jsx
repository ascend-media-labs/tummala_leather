import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

function useTransparentCutout(src) {
  const [resolvedSrc, setResolvedSrc] = useState('');

  useEffect(() => {
    if (!src || typeof document === 'undefined') return undefined;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;
        for (const c of corners) {
          bgR += data[c];
          bgG += data[c + 1];
          bgB += data[c + 2];
        }
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        const visited = new Uint8Array(w * h);
        const queue = [];
        const pushIfBg = (x, y) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          const p = idx * 4;
          const dist = Math.sqrt(
            (data[p] - bgR) ** 2 + (data[p + 1] - bgG) ** 2 + (data[p + 2] - bgB) ** 2
          );
          if (dist < 48) {
            visited[idx] = 1;
            queue.push(idx);
          }
        };
        for (let x = 0; x < w; x += 1) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y += 1) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }
        let head = 0;
        while (head < queue.length) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) pushIfBg(x - 1, y);
          if (x < w - 1) pushIfBg(x + 1, y);
          if (y > 0) pushIfBg(x, y - 1);
          if (y < h - 1) pushIfBg(x, y + 1);
        }
        ctx.putImageData(imageData, 0, 0);
        if (!cancelled) setResolvedSrc(canvas.toDataURL('image/png'));
      } catch {
        if (!cancelled) setResolvedSrc(src);
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return resolvedSrc || src;
}

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹1,999';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function EditorialBagsBeltsSection({ products = [] }) {
  const copy = useStoreCopy('EditorialBagsBelts');
  const EDITORIAL_COLLECTIONS = [
    {
      id: 'handbags',
      label: copy.shoulderToteBags,
      count: copy.pieces13,
      to: copy.routeShopCategoryLeatherBags,
      image: copy.imageImagesHeroHandbagJpg,
      caption: copy.structuredCognacPastelTotesWithSolid,
    },
    {
      id: 'belts',
      label: copy.artisanalLeatherBelts,
      count: copy.pieces24,
      to: copy.routeShopCategoryLeatherBelts,
      image: copy.imageImagesHeroEditorialBeltJpg,
      caption: copy.singlePieceFullGrainStrapsWith,
    },
    {
      id: 'laptop-bags',
      label: copy.laptopWorkBags,
      count: copy.pieces16,
      to: copy.routeShopQLaptop,
      image: copy.imageImagesHeroLaptopBagJpg,
      caption: copy.tailoredWorkdayBriefcasesCushioned16Sleeves,
    },
    {
      id: 'travel-backpacks',
      label: copy.backpacksWeekenders,
      count: copy.pieces18,
      to: copy.routeShopQBackpack,
      image: copy.imageImagesHeroEditorialBackpackJpg,
      caption: copy.cabinReadyLeatherDuffelsSculptedCity,
    },
  ];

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
    : copy.imageImagesHeroHandbagOpenJpg;
  const spotlightLink = spotlightProduct?.slug
    ? `/product/${spotlightProduct.slug}`
    : '/shop?category=leather-belts';

  return (
    <section className="mt-6">
      <div className="overflow-hidden border border-beige-200 bg-ivory-50">
        {/* 1. Top Dark Leather Editorial Banner with Seamlessly Blended Leather Swatches */}
        <div className="relative flex min-h-[200px] items-center overflow-hidden border-b border-beige-200 bg-gradient-to-r from-[#5D4133] via-[#6E4D3C] to-[#563A2D] px-6 py-6 sm:min-h-[225px] sm:px-12">
          {/* Right-side full-bleed leather swatches blended into the dark espresso gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden sm:w-[68%] lg:w-[58%]"
          >
            <img
              src={copy.imageImagesHeroLeatherSwatchesJpg}
              alt=""
              className="h-full w-full scale-110 object-cover object-center opacity-75 mix-blend-luminosity-0"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#5D4133] via-[#5D4133]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-l from-[#563A2D]/90 via-transparent to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#5D4133]/35 via-transparent to-[#563A2D]/45" />
          </div>

          <div className="relative z-10 max-w-xl text-left">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-ivory-100/85">
              {copy.tummalaAtelierMinimalisticLeatherGoods}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-light leading-[1.06] tracking-tight text-ivory-50 sm:text-5xl">
              {copy.theElements}
              <span className="block">{copy.ofStyle}</span>
            </h2>
            <Link
              to={copy.routeShopCategoryLeatherBags2}
              className="mt-4 inline-block border-b border-ivory-100/60 pb-0.5 text-xs font-medium uppercase tracking-[0.18em] text-ivory-50 transition-colors hover:border-ivory-50 hover:text-ivory-100"
            >
              {copy.explore}
            </Link>
          </div>
        </div>

        {/* 2. Interactive Collection Index + Portrait Preview */}
        <div className="grid items-center gap-6 px-6 sm:px-12 lg:grid-cols-12">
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
              <div className="mx-auto aspect-square w-full max-w-[332px] overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={active.id}
                    src={active.image}
                    alt={active.label}
                    initial={prefersReduced ? false : { opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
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
            to={copy.routeShopCategoryLeatherBelts2}
            className="group relative flex min-h-[320px] items-center justify-center overflow-hidden bg-[#F4F3F1] p-8 sm:min-h-[380px]"
          >
            <img
              src={copy.imageImagesHeroEditorialBeltJpg2}
              alt={copy.altTummalaLeatherBelts}
              className="h-64 w-64 object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105 sm:h-72 sm:w-72"
            />
            <span className="absolute bottom-5 left-6 text-[11px] font-medium uppercase tracking-[0.2em] text-espresso-900">
              {copy.artisanalBelts}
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
              {copy.viewPiece}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
