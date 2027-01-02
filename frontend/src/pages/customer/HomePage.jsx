import BannerCarousel from '../../components/customer/BannerCarousel.jsx';
import AtelierBox from '../../components/customer/AtelierBox.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { lazy, Suspense, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card } from '../../components/common/index.js';
import ScrollReveal from '../../components/common/ScrollReveal.jsx';
import { EmptyState, ErrorState } from '../../components/FeedbackStates.jsx';
import ProductGridSection from '../../components/customer/ProductGridSection.jsx';
import EditorialBagsBeltsSection from '../../components/customer/EditorialBagsBeltsSection.jsx';
import SignatureCollectionsSection from '../../components/customer/SignatureCollectionsSection.jsx';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

const AntigravityHero3D = lazy(
  () => import('../../components/customer/hero3d/AntigravityHero3D.jsx')
);
import { useGetHomepageDataQuery } from '../../features/customer/storefrontApi.js';

const SAMPLE_REVIEWS = [
  {
    _id: 'sample-review-1',
    rating: 5,
    title: 'Supple Full-Grain Craftsmanship',
    comment:
      'The cognac leather feels rich right out of the dust bag and the saddle stitching is spotless. Easily fits my 15-inch laptop and charger.',
    user: { name: 'Ananya Reddy' },
  },
  {
    _id: 'sample-review-2',
    rating: 5,
    title: 'Built for Weekend Travel',
    comment:
      'Took the Deccan Weekender Duffel on a 3-day trip—brass hardware is sturdy, straps sit comfortably, and the patina already looks amazing.',
    user: { name: 'Vikramaditya Rao' },
  },
  {
    _id: 'sample-review-3',
    rating: 5,
    title: 'Timeless Everyday Crossbody',
    comment:
      'Lightweight yet structured. The espresso finish pairs effortlessly with both office wear and casual outfits.',
    user: { name: 'Meera Krishnan' },
  },
  {
    _id: 'sample-review-4',
    rating: 5,
    title: 'Exceptional Leather Belt',
    comment:
      'Thick full-grain hide with zero cracking or peeling. You can immediately tell this is genuine atelier-grade leather.',
    user: { name: 'Rohan Deshmukh' },
  },
  {
    _id: 'sample-review-5',
    rating: 5,
    title: 'Thoughtful Packaging & Finish',
    comment:
      'Arrived on time in a protective cotton bag. The jacket fit is tailored and the lambskin is unbelievably soft.',
    user: { name: 'Karthik Varma' },
  },
];

export default function HomePage() {
  const copy = useStoreCopy('Home');

  const prefersReduced = useReducedMotion();
  const [showAllCategories, setShowAllCategories] = useState(false);

  const { data, isLoading, isError, refetch } = useGetHomepageDataQuery();

  const home = data?.data || {};
  const categories = home.categories || [];
  const featuredProducts = home.featuredProducts || [];
  const newArrivals = home.newArrivals || [];
  const bestsellers = home.bestsellers || [];
  const collectionBanners = home.banners?.collection || [];
  const reviews = home.reviews || [];
  const displayedReviews = reviews.length > 0 ? reviews : SAMPLE_REVIEWS;
  const reviewsRowRef = useRef(null);
  const mobileCategoriesRef = useRef(null);

  const scrollReviews = (dir) => {
    const el = reviewsRowRef.current;
    if (!el) return;
    const step = Math.max(280, el.clientWidth * 0.75);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const scrollMobileCategories = (dir) => {
    const el = mobileCategoriesRef.current;
    if (!el) return;
    const step = Math.max(240, el.clientWidth * 0.85);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="pb-4">
      <SeoHead
        title="Tummala Group — Handcrafted Leather Goods"
        description="Discover Tummala Group's handcrafted pastel and classic leather bags, wallets, belts, and accessories across India."
        canonicalPath="/"
        ogImage={home.banners?.hero?.[0]?.image?.url}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: home.settings?.brandName || 'Tummala Group',
          url: typeof window !== 'undefined' ? window.location.origin : '',
          sameAs: [home.settings?.socialLinks?.instagramUrl].filter(Boolean),
        }}
      />

      {copy.showHeroBanners && (
        <BannerCarousel banners={home.banners?.hero} fallbackLabel={copy.exploreCollection} />
      )}
      {/* 1. Interactive 3D Antigravity Hero Showroom */}
      {home.settings?.hero3d?.enabled !== false && (
        <Suspense
          fallback={
            <div className="flex min-h-[84vh] items-center justify-center border-b border-beige-200 bg-ivory-100">
              <p className="font-serif text-xl text-espresso-700">
                {copy.loading3dLeatherShowroom}
              </p>
            </div>
          }
        >
          <AntigravityHero3D hero3d={home.settings?.hero3d} />
        </Suspense>
      )}

      {isError && (
        <div className="pt-4">
          <ErrorState
            title={copy.unableToLoadStorefrontCatalog}
            message="Please check that the backend API is running."
            onRetry={refetch}
          />
        </div>
      )}

      {/* 2. Shop by Category — Luxury Trunk Slides In & Categories Emerge */}
      {copy.showPromoStrips &&
        home.banners?.promo_strip?.map((banner) => (
          <Link
            key={banner._id}
            to={banner.ctaLink || '/shop'}
            className="mt-4 flex items-center gap-4 bg-stone-100 p-3 text-sm text-stone-900"
          >
            <img src={banner.image?.url} alt="" className="size-16 rounded object-cover" />
            <span className="flex-1">
              <strong>{banner.title}</strong> {banner.subtitle}
            </span>
            <span className="underline">{banner.ctaLabel || copy.exploreCollection}</span>
          </Link>
        ))}
      {copy.showCategories && (
        <section className="pt-4">
          <div className="overflow-hidden rounded-3xl bg-ivory-50/95 px-6 py-6 shadow-soft sm:px-10 sm:py-7">
            <ScrollReveal direction="left" className="mb-5 text-left">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-leather-500">
                {copy.curatedCategories}
              </p>
              <h2 className="mt-1 whitespace-nowrap font-serif text-[22px] font-semibold text-espresso-900 sm:text-3xl">
                {copy.shopByCategory}
              </h2>
            </ScrollReveal>

            {isLoading ? (
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-8">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="space-y-3">
                    <div className="aspect-square animate-pulse rounded-2xl bg-beige-200/70" />
                    <div className="mx-auto h-4 w-24 animate-pulse rounded bg-beige-200/70" />
                  </div>
                ))}
              </div>
            ) : categories.length === 0 ? (
              <EmptyState
                title={copy.categoriesComingSoon}
                description={copy.activeLeatherCategoriesWillAppearHere}
              />
            ) : (
              <>
                <div className="grid grid-cols-1 min-w-0 items-center gap-6 lg:grid-cols-12">
                  <AtelierBox
                    brand={copy.tummala}
                    caption={copy.atelierBox}
                    replayLabel={copy.replayBox}
                  />
                  {/* Mobile: 2 cards per row x 2 rows with left/right scroll buttons */}
                  <div className="min-w-0 w-full sm:hidden">
                    {categories.length > 4 && (
                      <div className="mb-3 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => scrollMobileCategories(-1)}
                          aria-label="Scroll categories left"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-leather-300 bg-white text-espresso-900 shadow-xs transition-colors hover:border-espresso-900 hover:bg-beige-100"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollMobileCategories(1)}
                          aria-label="Scroll categories right"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-leather-300 bg-white text-espresso-900 shadow-xs transition-colors hover:border-espresso-900 hover:bg-beige-100"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    <div
                      ref={mobileCategoriesRef}
                      className="grid auto-cols-[calc((100%-12px)/2)] grid-flow-col grid-rows-2 gap-3 overflow-x-auto pb-2 scroll-smooth"
                    >
                      {categories.map((cat) => (
                        <Link
                          key={cat._id || cat.slug}
                          to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                          className="group flex flex-col items-center text-center"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-xl bg-ivory-50 p-2 shadow-[0_8px_18px_-6px_rgba(1,1,1,0.14)]">
                            <img
                              src={resolveLeatherImage(cat)}
                              alt={cat.name}
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <span className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-tight text-espresso-900">
                            {cat.name}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {/* Tablet & Desktop: unchanged */}
                  <div className="hidden sm:grid sm:grid-cols-3 sm:gap-5 lg:col-span-9 lg:grid-cols-5 lg:gap-6">
                    {(showAllCategories ? categories : categories.slice(0, 5)).map((cat, idx) => (
                      <motion.div
                        key={cat._id || cat.slug}
                        initial={
                          prefersReduced ? false : { x: -70, y: 14, scale: 0.35, opacity: 0 }
                        }
                        whileInView={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                        viewport={{ once: false, amount: 0.15 }}
                        transition={{
                          type: 'spring',
                          stiffness: 165,
                          damping: 18,
                          delay: prefersReduced ? 0 : showAllCategories ? 0 : 0.8 + idx * 0.1,
                        }}
                      >
                        <Link
                          to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                          className="group flex flex-col items-center text-center"
                        >
                          <div className="aspect-square w-full overflow-hidden rounded-2xl bg-ivory-50 p-3 shadow-[0_10px_24px_-8px_rgba(1,1,1,0.16)] transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_16px_30px_-8px_rgba(1,1,1,0.24)]">
                            <img
                              src={resolveLeatherImage(cat)}
                              alt={cat.name}
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <span className="mt-3 text-sm font-medium tracking-wide text-espresso-900 transition-colors group-hover:text-leather-600">
                            {cat.name}
                          </span>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 hidden justify-center sm:flex">
                  {categories.length > 5 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllCategories((prev) => !prev)}
                      className="group inline-flex flex-col items-center gap-1.5 text-xs font-semibold tracking-wide text-espresso-900 transition-colors hover:text-leather-600"
                    >
                      <span className="border-b-2 border-leather-500 pb-1 px-2">
                        {showAllCategories ? copy.showLess : copy.seeMore}
                      </span>
                      {showAllCategories ? (
                        <ChevronUp className="h-4 w-4 text-espresso-800 transition-transform group-hover:-translate-y-0.5" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-espresso-800 transition-transform group-hover:translate-y-0.5" />
                      )}
                    </button>
                  ) : (
                    <Link
                      to={copy.routeShop}
                      className="group inline-flex flex-col items-center gap-1.5 text-xs font-semibold tracking-wide text-espresso-900 transition-colors hover:text-leather-600"
                    >
                      <span className="border-b-2 border-leather-500 pb-1 px-2">
                        {copy.seeMore}
                      </span>
                      <ChevronDown className="h-4 w-4 text-espresso-800 transition-transform group-hover:translate-y-0.5" />
                    </Link>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* 2.5 Editorial Bags & Belts Showcase */}
      {copy.showEditorial && (
        <ScrollReveal direction="left">
          <EditorialBagsBeltsSection products={[...featuredProducts, ...bestsellers]} />
        </ScrollReveal>
      )}

      {/* 2.6 Signature Collections (Men's, Women's & Travel Lookbook) */}
      {copy.showCollections && (
        <ScrollReveal direction="top">
          <SignatureCollectionsSection />
        </ScrollReveal>
      )}

      {/* 3. Featured Products */}
      {copy.showFeatured && (
        <ProductGridSection
          eyebrow={copy.signatureEdit}
          title={copy.featuredProducts}
          viewAllTo={copy.routeShopFeaturedTrue}
          products={featuredProducts}
          isLoading={isLoading}
        />
      )}

      {/* 4. Promotional Collection Banners */}
      {copy.showBanners && (
        <ScrollReveal direction="right">
          <BannerCarousel
            banners={collectionBanners}
            eyebrow={copy.collectionSpotlight}
            fallbackLabel={copy.exploreCollection}
          />
        </ScrollReveal>
      )}

      {/* 5. New Arrivals */}
      {copy.showNewArrivals && (
        <ProductGridSection
          eyebrow={copy.justCrafted}
          title={copy.newArrivals}
          viewAllTo={copy.routeShopSortNewest}
          products={newArrivals}
          isLoading={isLoading}
        />
      )}

      {/* 6. Bestselling Products */}
      {copy.showBestsellers && (
        <ProductGridSection
          eyebrow={copy.mostLoved}
          title={copy.bestsellingProducts}
          viewAllTo={copy.routeShopBestsellerTrue}
          products={bestsellers}
          isLoading={isLoading}
        />
      )}

      {/* 7. Leather Craftsmanship Storytelling */}
      {copy.showCraftsmanship && (
        <section className="mt-6">
          <div className="grid overflow-hidden border border-beige-200 bg-beige-100/60 lg:grid-cols-12">
            <ScrollReveal direction="left" className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
              <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
                {copy.ourHeritageOfArtistry}
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-espresso-900 sm:text-4xl">
                {copy.madeToLastDesignedForSoft}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-espresso-700">
                {copy.everyTummalaGroupPieceBeginsWith}
              </p>
              <div className="mt-6">
                <Link to={copy.routeShop2}>
                  <Button variant="primary">
                    {copy.exploreCraftsmanship}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="right" className="relative min-h-[280px] overflow-hidden border-t border-beige-200 bg-espresso-900 lg:col-span-6 lg:min-h-[360px] lg:border-l lg:border-t-0">
              {/* Slow cinematic Ken Burns camera pan across the leather atelier */}
              <motion.img
                src={copy.imageImagesHeroAtelierCraftJpg}
                alt={copy.altTummalaLeatherAtelierWorkshopAndHand}
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        scale: [1.02, 1.1, 1.04, 1.02],
                        x: ['0%', '-2.5%', '1.5%', '0%'],
                        y: ['0%', '-1.5%', '1%', '0%'],
                      }
                }
                transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
                className="h-full w-full object-cover"
              />

              {/* Warm sunlit film vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso-900/75 via-espresso-900/15 to-transparent"
              />

              {/* Live animated saddle-stitching seam */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6">
                <svg
                  viewBox="0 0 360 20"
                  className="mb-2.5 h-4 w-56 overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d="M 4 10 Q 90 4, 180 10 T 356 10"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.5"
                  />
                  <motion.path
                    d="M 4 10 Q 90 4, 180 10 T 356 10"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeDasharray="8 6"
                    strokeLinecap="round"
                    initial={prefersReduced ? false : { pathLength: 0 }}
                    animate={prefersReduced ? { pathLength: 1 } : { pathLength: [0, 1, 1] }}
                    transition={{
                      duration: 4.5,
                      repeat: Infinity,
                      repeatDelay: 0.8,
                      ease: 'easeInOut',
                    }}
                  />
                </svg>
                <div className="flex items-center justify-between text-ivory-50">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ivory-50">
                      {copy.atelierFilmHandStitched}
                    </p>
                    <p className="mt-0.5 font-serif text-lg font-medium text-ivory-50">
                      {copy.craftedInIndiaStitchByStitch}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-100/30 bg-espresso-900/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-ivory-100 backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-pastel-honey" />
                    {copy.liveCraft}
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* 8. Brand Benefits */}
      {copy.showBenefits && (
        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: copy.genuineLeatherCraft,
              desc: copy.ethicallySourcedFullGrainHidesFinished,
            },
            {
              icon: Truck,
              title: copy.panIndiaShipping,
              desc: copy.trackedCourierDeliveryAcrossIndiaWith,
            },
            {
              icon: ShieldCheck,
              title: copy.upiCardCheckout,
              desc: copy.secureRazorpayPaymentsAndHassleFree,
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            const dirs = ['left', 'top', 'right'];
            return (
              <ScrollReveal key={item.title} direction={dirs[idx % 3]} delay={idx * 0.08}>
                <Card className="h-full p-6">
                  <div className="inline-flex rounded-xl bg-beige-100 p-3 text-leather-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-xl font-semibold text-espresso-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-espresso-700">{item.desc}</p>
                </Card>
              </ScrollReveal>
            );
          })}
        </section>
      )}

      {/* 9. Customer Reviews (Real DB-Backed Only) */}
      {copy.showReviews && (
        <section className="mt-6">
          <ScrollReveal
            direction="left"
            className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-beige-200 pb-3"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
                {copy.verifiedVoices}
              </p>
              <h2 className="mt-1 text-3xl font-semibold text-espresso-900">
                {copy.customerReviews}
              </h2>
            </div>
            {displayedReviews.length > 4 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollReviews(-1)}
                  aria-label="Scroll reviews left"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-beige-300 bg-white text-espresso-800 transition-colors hover:border-espresso-900 hover:bg-beige-100"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollReviews(1)}
                  aria-label="Scroll reviews right"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-beige-300 bg-white text-espresso-800 transition-colors hover:border-espresso-900 hover:bg-beige-100"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </ScrollReveal>

          {displayedReviews.length === 0 ? (
            <EmptyState
              title={copy.noPublishedReviewsYet}
              description={copy.verifiedCustomerReviewsWillAppearHere}
            />
          ) : (
            <div
              ref={reviewsRowRef}
              className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 scroll-smooth"
            >
              {displayedReviews.map((review, idx) => (
                <ScrollReveal
                  key={review._id}
                  direction="top"
                  delay={Math.min(idx, 3) * 0.08}
                  className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-10px)] md:w-[calc(33.333%-13.33px)] lg:w-[calc(25%-15px)]"
                >
                  <Card className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center gap-1 text-leather-500">
                        {Array.from({ length: review.rating || 5 }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      {review.title && (
                        <h3 className="mt-3 font-serif text-lg font-semibold text-espresso-900">
                          {review.title}
                        </h3>
                      )}
                      <p className="mt-2 text-sm text-espresso-700">{review.comment}</p>
                    </div>
                    <p className="mt-4 text-xs font-medium text-espresso-900">
                      — {review.user?.name || 'Verified Customer'}
                    </p>
                  </Card>
                </ScrollReveal>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
