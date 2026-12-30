import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { lazy, Suspense, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Crown,
  Instagram,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card } from '../../components/common/index.js';
import { EmptyState, ErrorState } from '../../components/FeedbackStates.jsx';
import ProductGridSection from '../../components/customer/ProductGridSection.jsx';
import EditorialBagsBeltsSection from '../../components/customer/EditorialBagsBeltsSection.jsx';
import SignatureCollectionsSection from '../../components/customer/SignatureCollectionsSection.jsx';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

const AntigravityHero3D = lazy(
  () => import('../../components/customer/hero3d/AntigravityHero3D.jsx')
);
import {
  useGetHomepageDataQuery,
  useSubscribeNewsletterMutation,
} from '../../features/customer/storefrontApi.js';

const newsletterFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export default function HomePage() {
  const copy = useStoreCopy('Home');

  const prefersReduced = useReducedMotion();
  const [showAllCategories, setShowAllCategories] = useState(false);

  const { data, isLoading, isError, refetch } = useGetHomepageDataQuery();
  const [subscribeNewsletter, { isLoading: subscribing }] = useSubscribeNewsletterMutation();

  const home = data?.data || {};
  const categories = home.categories || [];
  const featuredProducts = home.featuredProducts || [];
  const newArrivals = home.newArrivals || [];
  const bestsellers = home.bestsellers || [];
  const collectionBanners = home.banners?.collection || [];
  const reviews = home.reviews || [];
  const instagramHandle =
    home.settings?.instagramHandle || import.meta.env.VITE_INSTAGRAM_HANDLE || 'tummalagroup';
  const instagramUrl =
    home.settings?.socialLinks?.instagramUrl || `https://instagram.com/${instagramHandle}`;
  const instagramShowcase = home.settings?.instagramShowcase || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(newsletterFormSchema),
    defaultValues: { email: '' },
  });

  const onSubscribe = async (values) => {
    try {
      await subscribeNewsletter({ email: values.email, source: 'homepage' }).unwrap();
      toast.success('Subscribed to Tummala Group updates');
      reset();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to subscribe right now');
    }
  };

  return (
    <div className="pb-4">
      <SeoHead
        title="Tummala Group — Handcrafted Leather Goods"
        description="Discover Tummala Group's handcrafted pastel and classic leather bags, wallets, belts, and accessories across India."
        canonicalPath="/"
        ogImage={home.banners?.hero?.[0]?.imageUrl}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: home.settings?.brandName || 'Tummala Group',
          url: typeof window !== 'undefined' ? window.location.origin : '',
          sameAs: [home.settings?.socialLinks?.instagramUrl].filter(Boolean),
        }}
      />

      {copy.showHeroBanners &&
        home.banners?.hero?.map((banner) => (
          <Link
            key={banner._id}
            to={banner.ctaLink || '/shop'}
            className="relative mt-4 block overflow-hidden rounded-xl bg-stone-900 text-white"
          >
            <img
              src={banner.image?.url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="relative bg-gradient-to-r from-black/80 to-transparent px-6 py-14 sm:px-12 sm:py-28">
              <h2 className="max-w-lg text-4xl text-white">{banner.title}</h2>
              <p className="mt-2 max-w-md">{banner.subtitle}</p>
              <span className="mt-6 inline-block border-b">
                {banner.ctaLabel || copy.exploreCollection}
              </span>
            </div>
          </Link>
        ))}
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
            <div className="mb-5 text-left">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-leather-500">
                {copy.curatedCategories}
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso-900">
                {copy.shopByCategory}
              </h2>
            </div>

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
                <div className="grid items-center gap-6 lg:grid-cols-12">
                  {/* Left: Atelier Leather Trunk sliding in from the side & opening */}
                  <motion.div
                    initial={prefersReduced ? false : { x: -80, opacity: 0 }}
                    whileInView={{ x: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col items-center justify-center lg:col-span-3"
                  >
                    <div className="relative flex h-44 w-48 flex-col items-center justify-end">
                      {/* Warm golden spotlight aura spilling out after the box opens */}
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, scale: 0.6 }}
                        whileInView={
                          prefersReduced
                            ? { opacity: 1, scale: 1 }
                            : { opacity: [0, 1, 0.85, 1], scale: [0.6, 1.12, 1.04, 1.1] }
                        }
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 1.4, delay: 0.25, ease: 'easeOut' }}
                        className="pointer-events-none absolute -top-4 inset-x-0 mx-auto h-32 w-48 rounded-full bg-[radial-gradient(circle,rgba(255,228,170,0.85)_0%,rgba(226,178,118,0.4)_48%,transparent_75%)] blur-lg"
                      />

                      {/* Hinged Box Lid opening upward */}
                      <motion.div
                        initial={prefersReduced ? false : { rotate: 0, y: 0 }}
                        whileInView={{ rotate: -28, y: -16, x: -6 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.55, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformOrigin: 'left bottom' }}
                        className="relative z-10 h-9 w-40 rounded-t-xl border border-[#E4BD85]/80 bg-gradient-to-b from-[#78513E] to-[#4F3326] shadow-[0_6px_18px_rgba(228,189,133,0.35)]"
                      >
                        <div className="mx-auto mt-2 h-1 w-14 rounded-full bg-[#F5DCAA]/90 shadow-[0_0_8px_rgba(245,220,170,0.75)]" />
                      </motion.div>

                      {/* Highlighted Open Trunk Base */}
                      <motion.div
                        initial={
                          prefersReduced
                            ? false
                            : { boxShadow: '0 14px 24px -8px rgba(45,28,18,0.35)' }
                        }
                        whileInView={{
                          boxShadow:
                            '0 0 34px rgba(235,194,132,0.58), 0 20px 36px -8px rgba(45,28,18,0.5)',
                        }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.65, delay: 0.35 }}
                        className="relative z-20 flex h-24 w-40 flex-col items-center justify-center overflow-hidden rounded-b-2xl rounded-t-sm border-2 border-[#E4BD85]/85 bg-gradient-to-br from-[#634131] via-[#4A2F23] to-[#321F17]"
                      >
                        {/* Golden inner rim highlight */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#FFE6B8] to-transparent opacity-90"
                        />
                        {/* Brass clasps */}
                        <span className="absolute -top-0.5 left-5 h-3 w-3.5 rounded-sm bg-gradient-to-b from-[#FFE6B5] to-[#C89B5E] shadow-[0_0_8px_rgba(255,230,181,0.8)]" />
                        <span className="absolute -top-0.5 right-5 h-3 w-3.5 rounded-sm bg-gradient-to-b from-[#FFE6B5] to-[#C89B5E] shadow-[0_0_8px_rgba(255,230,181,0.8)]" />
                        <span className="font-serif text-xs font-semibold uppercase tracking-[0.26em] text-[#FFE8BD] drop-shadow-[0_0_10px_rgba(255,232,189,0.65)]">
                          {copy.tummala}
                        </span>
                        <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.22em] text-ivory-100/85">
                          {copy.atelierBox}
                        </span>
                      </motion.div>
                    </div>
                  </motion.div>

                  {/* Right: Categories emerging out of the box */}
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:col-span-9 lg:grid-cols-5 lg:gap-6">
                    {(showAllCategories ? categories : categories.slice(0, 5)).map((cat, idx) => (
                      <motion.div
                        key={cat._id || cat.slug}
                        initial={
                          prefersReduced ? false : { x: -70, y: 14, scale: 0.35, opacity: 0 }
                        }
                        whileInView={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          type: 'spring',
                          stiffness: 165,
                          damping: 18,
                          delay: prefersReduced ? 0 : 0.25 + idx * 0.08,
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

                <div className="mt-5 flex justify-center">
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
        <EditorialBagsBeltsSection products={[...featuredProducts, ...bestsellers]} />
      )}

      {/* 2.6 Signature Collections (Men's, Women's & Travel Lookbook) */}
      {copy.showCollections && <SignatureCollectionsSection />}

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

      {/* 4. New Arrivals */}
      {copy.showNewArrivals && (
        <ProductGridSection
          eyebrow={copy.justCrafted}
          title={copy.newArrivals}
          viewAllTo={copy.routeShopSortNewest}
          products={newArrivals}
          isLoading={isLoading}
        />
      )}

      {/* 5. Bestselling Products */}
      {copy.showBestsellers && (
        <ProductGridSection
          eyebrow={copy.mostLoved}
          title={copy.bestsellingProducts}
          viewAllTo={copy.routeShopBestsellerTrue}
          products={bestsellers}
          isLoading={isLoading}
        />
      )}

      {/* 6. Leather Craftsmanship Storytelling */}
      {copy.showCraftsmanship && (
        <section className="mt-6">
          <div className="grid overflow-hidden border border-beige-200 bg-beige-100/60 lg:grid-cols-12">
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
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
            </div>
            <div className="relative min-h-[280px] overflow-hidden border-t border-beige-200 bg-espresso-900 lg:col-span-6 lg:min-h-[360px] lg:border-l lg:border-t-0">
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
            </div>
          </div>
        </section>
      )}

      {/* 7. Promotional Collection Banners */}
      {copy.showBanners && collectionBanners.length > 0 && (
        <section className="mx-[calc(50%-50cqw)] mt-6 grid gap-6">
          {collectionBanners.map((banner) => (
            <Link
              key={banner._id}
              to={banner.ctaLink || '/shop'}
              className="group relative isolate block overflow-hidden bg-stone-900 text-white hover:no-underline focus-visible:outline-offset-[-4px]"
            >
              {banner.image?.url && (
                <picture>
                  {banner.image.mobileUrl && (
                    <source media="(max-width: 639px)" srcSet={banner.image.mobileUrl} />
                  )}
                  <img
                    src={banner.image.url}
                    alt={banner.image.alt || ''}
                    loading="lazy"
                    className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center] sm:object-center"
                  />
                </picture>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-linear-to-r from-black/80 via-black/55 to-black/15 sm:via-black/45 sm:to-transparent"
              />
              <div className="storefront-width flex min-h-[clamp(19rem,32vw,34rem)] flex-col items-start justify-center py-10 sm:py-14">
                <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em]">
                  <span className="h-px w-8 bg-white/80" />
                  {copy.collectionSpotlight}
                </p>
                <h2 className="mt-4 max-w-[18ch] text-balance break-words text-3xl font-medium leading-[1.12] text-white sm:text-5xl lg:text-6xl">
                  {banner.title}
                </h2>
                {banner.subtitle && (
                  <p className="mt-3 max-w-lg break-words text-sm leading-relaxed text-white/95 sm:text-base">
                    {banner.subtitle}
                  </p>
                )}
                <span className="mt-6 inline-flex items-center gap-4 rounded-md bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-stone-950 transition-colors group-hover:bg-stone-200">
                  {banner.ctaLabel || copy.exploreCollection}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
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
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <div className="inline-flex rounded-xl bg-beige-100 p-3 text-leather-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-xl font-semibold text-espresso-900">{item.title}</h3>
                <p className="mt-2 text-sm text-espresso-700">{item.desc}</p>
              </Card>
            );
          })}
        </section>
      )}

      {/* 9. Customer Reviews (Real DB-Backed Only) */}
      {copy.showReviews && (
        <section className="mt-6">
          <div className="mb-4 border-b border-beige-200 pb-3">
            <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
              {copy.verifiedVoices}
            </p>
            <h2 className="mt-1 text-3xl font-semibold text-espresso-900">
              {copy.customerReviews}
            </h2>
          </div>

          {reviews.length === 0 ? (
            <EmptyState
              title={copy.noPublishedReviewsYet}
              description={copy.verifiedCustomerReviewsWillAppearHere}
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((review) => (
                <Card key={review._id} className="p-6">
                  <div className="flex items-center gap-1 text-leather-500">
                    {Array.from({ length: review.rating || 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  {review.title && (
                    <h3 className="mt-3 font-serif text-lg font-semibold text-espresso-900">
                      {review.title}
                    </h3>
                  )}
                  <p className="mt-2 text-sm text-espresso-700">{review.comment}</p>
                  <p className="mt-4 text-xs font-medium text-espresso-900">
                    — {review.user?.name || 'Verified Customer'}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 10. Instagram Showcase */}
      {copy.showInstagram && (
        <section className="mt-6">
          <div className="rounded-2xl border border-beige-200 bg-ivory-50 p-6 text-left shadow-soft">
            <Instagram className="h-6 w-6 text-leather-600" />
            <h2 className="mt-3 text-2xl font-semibold text-espresso-900">
              {copy.follow}
              {instagramHandle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-espresso-700">
              {copy.dailyAtelierStoriesPastelLeatherStyling}
            </p>

            {instagramShowcase.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {instagramShowcase.slice(0, 4).map((post, idx) => (
                  <a
                    key={idx}
                    href={post.postUrl || instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group overflow-hidden rounded-xl border border-beige-200 bg-ivory-100 text-left"
                  >
                    <img
                      src={post.imageUrl}
                      alt={post.caption || 'Tummala Instagram post'}
                      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {post.caption && (
                      <p className="line-clamp-2 p-3 text-xs text-espresso-700">{post.caption}</p>
                    )}
                  </a>
                ))}
              </div>
            )}

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block"
            >
              <Button variant="secondary" size="sm">
                {copy.visitInstagram}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </a>
          </div>
        </section>
      )}

      {/* 11. Newsletter Subscription */}
      {copy.showNewsletter && (
        <section className="mt-6 text-left">
          <Card className="bg-beige-100/60 p-6 sm:p-8">
            <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
              {copy.joinTheAtelier}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-espresso-900 sm:text-3xl">
              {copy.receiveNewCollectionNotes}
            </h2>
            <p className="mt-2 text-sm text-espresso-700">{copy.beTheFirstToKnowAbout}</p>

            <form
              onSubmit={handleSubmit(onSubscribe)}
              className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
              noValidate
            >
              <div className="flex-1 text-left">
                <input
                  type="email"
                  {...register('email')}
                  placeholder={copy.youExampleCom}
                  aria-label="Email address for newsletter"
                  className="w-full rounded-xl border border-beige-200 bg-ivory-50 px-4 py-3 text-sm focus:border-leather-500 focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-pastel-terracotta">{errors.email.message}</p>
                )}
              </div>
              <Button type="submit" variant="editorial" size="lg" isLoading={subscribing}>
                {copy.subscribe}
              </Button>
            </form>
          </Card>
        </section>
      )}
    </div>
  );
}
