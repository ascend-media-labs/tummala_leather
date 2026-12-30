import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';

export default function BannerCarousel({ banners, eyebrow, fallbackLabel }) {
  const [slide, setSlide] = useState(0);
  if (!banners?.length) return null;
  const count = banners.length;
  const index = slide % count;
  const banner = banners[index];
  const portrait = banners.some((item) => item.image?.mobileUrl);
  const frame = portrait ? 'aspect-[4/5] sm:aspect-[1920/700]' : 'aspect-[1920/700]';
  const responsiveImage = banner.image?.mobileUrl && (
    <source media="(max-width: 639px)" srcSet={banner.image.mobileUrl} />
  );

  return (
    <section
      aria-label={eyebrow || 'Featured promotions'}
      aria-roledescription="carousel"
      className={
        'relative mx-[calc(50%-50cqw)] mt-6 overflow-hidden bg-stone-900 text-white ' +
        (count > 1 ? frame : '')
      }
    >
      <Link
        to={banner.ctaLink || '/shop'}
        className={
          'group block focus-visible:outline-offset-[-4px] ' +
          (count > 1 ? 'absolute inset-0' : 'relative')
        }
      >
        {/* A single slide follows its artwork. Multiple slides share one stable frame. */}
        {count > 1 && (
          <picture aria-hidden="true">
            {responsiveImage}
            <img
              src={banner.image?.url}
              alt=""
              className="absolute inset-0 size-full scale-110 object-cover blur-xl"
            />
          </picture>
        )}
        <picture key={banner._id || index}>
          {responsiveImage}
          <img
            src={banner.image?.url}
            alt={banner.image?.alt || ''}
            className={
              count > 1
                ? 'absolute inset-0 size-full object-contain'
                : 'block h-auto w-full object-contain ' +
                  (portrait
                    ? 'aspect-[auto_4/5] sm:aspect-[auto_1920/700]'
                    : 'aspect-[auto_1920/700]')
            }
          />
        </picture>
        <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/45 to-transparent" />
        <div
          aria-live="polite"
          className="absolute inset-x-[8.333%] inset-y-[7.143%] flex flex-col items-start justify-center"
        >
          {eyebrow && (
            <p className="mb-3 hidden text-[11px] uppercase tracking-[0.2em] md:block">{eyebrow}</p>
          )}
          <h2
            className={
              'line-clamp-2 max-w-[20ch] break-words font-medium leading-[1.08] text-white sm:text-[4vw] ' +
              (portrait ? 'text-3xl' : 'text-[4.6vw]')
            }
          >
            {banner.title}
          </h2>
          {banner.subtitle && (
            <p
              className={
                'mt-1 max-w-lg break-words text-sm sm:mt-3 sm:line-clamp-2 lg:text-base ' +
                (portrait ? 'line-clamp-3' : 'hidden')
              }
            >
              {banner.subtitle}
            </p>
          )}
          <span className="mt-2 inline-flex max-w-full items-center gap-2 rounded bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-950 group-hover:bg-stone-200 sm:mt-5 sm:px-6 sm:py-3 sm:text-xs">
            <span className="truncate">{banner.ctaLabel || fallbackLabel}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
        </div>
      </Link>
      {count > 1 && (
        <>
          {[-1, 1].map((direction) => {
            const Icon = direction === 1 ? ChevronRight : ChevronLeft;
            return (
              <button
                key={direction}
                aria-label={direction === 1 ? 'Next banner' : 'Previous banner'}
                onClick={() => setSlide((index + direction + count) % count)}
                className={
                  'absolute top-1/2 grid size-[8vw] max-h-12 max-w-12 -translate-y-1/2 place-items-center rounded-full bg-black/40 hover:bg-black/70 ' +
                  (direction === 1 ? 'right-0 sm:right-[1%]' : 'left-0 sm:left-[1%]')
                }
              >
                <Icon />
              </button>
            );
          })}
          <div className="absolute inset-x-0 bottom-0 mx-auto flex w-fit max-w-full overflow-x-auto sm:bottom-[1%]">
            {banners.map((item, i) => (
              <button
                key={item._id || i}
                aria-label={'Show banner ' + (i + 1)}
                aria-current={index === i}
                onClick={() => setSlide(i)}
                className="grid size-6 shrink-0 place-items-center"
              >
                <span
                  className={
                    'size-2 rounded-full shadow ' + (index === i ? 'bg-white' : 'bg-white/50')
                  }
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
