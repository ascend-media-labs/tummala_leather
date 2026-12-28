import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  ArrowUpRight,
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
import {
  useGetHomepageDataQuery,
  useSubscribeNewsletterMutation,
} from '../../features/customer/storefrontApi.js';

const newsletterFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export default function HomePage() {
  const prefersReduced = useReducedMotion();
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroParallaxY = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 40]);

  const { data, isLoading, isError, refetch } = useGetHomepageDataQuery();
  const [subscribeNewsletter, { isLoading: subscribing }] = useSubscribeNewsletterMutation();

  const home = data?.data || {};
  const categories = home.categories || [];
  const featuredProducts = home.featuredProducts || [];
  const newArrivals = home.newArrivals || [];
  const bestsellers = home.bestsellers || [];
  const heroBanner = home.banners?.hero?.[0];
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
    <div className="pb-16">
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

      {/* 1. Animated Editorial Hero Section */}
      <section ref={heroRef} className="overflow-hidden border-b border-beige-200 bg-ivory-100">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col justify-between border-b border-beige-200 px-6 py-12 sm:px-10 lg:col-span-7 lg:border-b-0 lg:border-r lg:py-20"
          >
            <div>
              <motion.span
                initial={prefersReduced ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.1 }}
                className="inline-flex items-center gap-2 rounded-full border border-beige-300 bg-ivory-50 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-leather-600"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Timeless Artistry in Leather
              </motion.span>

              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.18 }}
                className="mt-6 font-serif text-4xl font-semibold leading-[1.03] tracking-tight text-espresso-900 sm:text-6xl lg:text-[4.25rem]"
              >
                {heroBanner?.title || (
                  <>
                    Every Stitch Holds{' '}
                    <span className="italic font-medium text-leather-600">Timeless Grace</span>
                  </>
                )}
              </motion.h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.28 }}
                className="mt-6 max-w-lg text-sm leading-relaxed text-espresso-700 sm:text-base"
              >
                {heroBanner?.subtitle ||
                  'Masterfully handcrafted in pastel ivory, dusty rose, and warm cognac hides — designed to empower everyday elegance across India.'}
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.36 }}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <Link to={heroBanner?.ctaLink || '/shop'}>
                  <Button variant="editorial" size="lg">
                    {heroBanner?.ctaLabel || 'Discover Your Signature Bag'}
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/size-guide">
                  <Button variant="secondary" size="lg">
                    Size Guide
                  </Button>
                </Link>
              </motion.div>
            </div>

            <div className="mt-12 grid gap-4 border-t border-beige-200 pt-6 sm:grid-cols-2">
              <div className="inline-flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-leather-600">
                  <Crown className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-espresso-900">
                    Never Compromise on Quality
                  </p>
                  <p className="text-[11px] text-espresso-700">
                    Full-grain leather &amp; solid brass hardware
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-beige-100 text-leather-600">
                  <Truck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-espresso-900">Pan-India Delivery</p>
                  <p className="text-[11px] text-espresso-700">
                    UPI, Cards &amp; tracked courier dispatch
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="relative flex flex-col justify-between bg-gradient-to-b from-beige-100/70 via-rose-100/35 to-ivory-100 p-6 sm:p-10 lg:col-span-5">
            <div className="flex items-center justify-between">
              <Badge variant="tan">Atelier Spotlight</Badge>
              <span className="text-[11px] font-medium uppercase tracking-widest text-espresso-700">
                India Direct
              </span>
            </div>

            <motion.div
              style={{ y: heroParallaxY }}
              className="relative my-8 flex flex-1 items-center justify-center"
            >
              {/* Rotating circular atelier seal */}
              <motion.div
                animate={prefersReduced ? undefined : { rotate: 360 }}
                transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute -left-2 top-4 z-10 flex h-20 w-20 items-center justify-center rounded-full border border-leather-500/30 bg-ivory-50/90 text-center shadow-sm sm:left-2"
              >
                <span className="px-2 text-[8px] font-semibold uppercase tracking-[0.18em] text-espresso-800">
                  Tummala • Fine Craft •
                </span>
              </motion.div>

              <motion.div
                animate={prefersReduced ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="relative w-full max-w-xs overflow-hidden rounded-t-full border border-beige-200 bg-ivory-50 p-5 shadow-soft"
              >
                {heroBanner?.image?.url ? (
                  <img
                    src={heroBanner.image.url}
                    alt={heroBanner.title || 'Tummala Group Handcrafted Leather'}
                    className="aspect-[4/5] w-full rounded-t-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-t-full bg-gradient-to-b from-beige-100/80 to-rose-100/40 p-6">
                    <svg
                      viewBox="0 0 220 220"
                      className="h-44 w-44 drop-shadow-md"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      role="img"
                      aria-label="Handcrafted Leather Saddle Bag Illustration"
                    >
                      <path
                        d="M72 86C72 48 148 48 148 86"
                        stroke="#654536"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <rect
                        x="42"
                        y="86"
                        width="136"
                        height="98"
                        rx="36"
                        fill="#A8795C"
                        stroke="#654536"
                        strokeWidth="3"
                      />
                      <path
                        d="M44 108C44 95 55 86 68 86H152C165 86 176 95 176 108V124C176 144 146 154 110 154C74 154 44 144 44 124V108Z"
                        fill="#8C5F44"
                        stroke="#654536"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M54 112C54 134 80 144 110 144C140 144 166 134 166 112"
                        stroke="#E8D5C4"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                      <rect
                        x="101"
                        y="132"
                        width="18"
                        height="26"
                        rx="5"
                        fill="#FAF7F2"
                        stroke="#654536"
                        strokeWidth="2.5"
                      />
                      <circle cx="110" cy="145" r="3" fill="#654536" />
                    </svg>
                    <p className="mt-3 font-serif text-lg font-medium italic text-espresso-900">
                      Signature Saddle Edit
                    </p>
                    <p className="mt-0.5 text-[11px] uppercase tracking-[0.2em] text-espresso-700">
                      Pastel &amp; Cognac Leather
                    </p>
                  </div>
                )}
              </motion.div>
            </motion.div>

            <div className="flex items-center justify-between border-t border-beige-200 pt-4 text-xs text-espresso-700">
              <span>UPI • Cards • Netbanking</span>
              <Link to="/shop" className="font-semibold text-leather-600 hover:underline">
                Explore All →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {isError && (
        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <ErrorState
            title="Unable to load storefront catalog"
            message="Please check that the backend API is running."
            onRetry={refetch}
          />
        </div>
      )}

      {/* 2. Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between border-b border-beige-200 pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
              Curated Categories
            </p>
            <h2 className="mt-1 text-3xl font-semibold text-espresso-900">Shop by Category</h2>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-leather-600 hover:underline">
            All Categories →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-36 animate-pulse rounded-2xl bg-beige-200/70" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            title="Categories Coming Soon"
            description="Active leather categories will appear here once seeded or created in the admin dashboard."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat._id || cat.slug}
                to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col justify-between rounded-2xl border border-beige-200 bg-ivory-50 p-6 transition-all hover:border-leather-400 hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-xl font-semibold text-espresso-900 group-hover:text-leather-600">
                    {cat.name}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-espresso-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="mt-3 line-clamp-2 text-xs text-espresso-700">
                  {cat.description || 'Explore handcrafted leather pieces.'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Featured Products */}
      <ProductGridSection
        eyebrow="Signature Edit"
        title="Featured Products"
        viewAllTo="/shop?featured=true"
        products={featuredProducts}
        isLoading={isLoading}
      />

      {/* 4. New Arrivals */}
      <ProductGridSection
        eyebrow="Just Crafted"
        title="New Arrivals"
        viewAllTo="/shop?sort=newest"
        products={newArrivals}
        isLoading={isLoading}
      />

      {/* 5. Bestselling Products */}
      <ProductGridSection
        eyebrow="Most Loved"
        title="Bestselling Products"
        viewAllTo="/shop?bestseller=true"
        products={bestsellers}
        isLoading={isLoading}
      />

      {/* 6. Leather Craftsmanship Storytelling */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden border border-beige-200 bg-beige-100/60 lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
            <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
              Our Heritage of Artistry
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-espresso-900 sm:text-4xl">
              Made to Last, Designed for Soft Elegance
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-espresso-700">
              Every Tummala Group piece begins with carefully selected full-grain and vegetable-tanned
              hides. Hand-stitched edges, pastel-dyed finishes, and solid brass hardware ensure your
              bag ages with character across years of everyday carry.
            </p>
            <div className="mt-6">
              <Link to="/shop">
                <Button variant="primary">
                  Explore Craftsmanship
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex min-h-[260px] items-center justify-center border-t border-beige-200 bg-ivory-50 p-8 lg:col-span-6 lg:border-l lg:border-t-0">
            <div className="w-full max-w-sm border border-dashed border-beige-300 bg-rose-100/40 p-10 text-center">
              <p className="font-serif text-2xl italic text-leather-600">
                Crafted in India
              </p>
              <p className="mt-2 text-xs text-espresso-700">
                [DEV PLACEHOLDER — Atelier Craftsmanship Photography]
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Promotional Collection Banners */}
      {collectionBanners.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            {collectionBanners.map((banner) => (
              <Link
                key={banner._id}
                to={banner.ctaLink || '/shop'}
                className="group relative overflow-hidden rounded-2xl border border-beige-200 bg-ivory-50 p-8 shadow-soft"
              >
                <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
                  Collection Spotlight
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-espresso-900 group-hover:text-leather-600">
                  {banner.title}
                </h3>
                {banner.subtitle && (
                  <p className="mt-2 text-sm text-espresso-700">{banner.subtitle}</p>
                )}
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-leather-600">
                  {banner.ctaLabel || 'Explore Collection'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 8. Brand Benefits */}
      <section className="mx-auto mt-16 grid max-w-7xl gap-6 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
        {[
          {
            icon: Sparkles,
            title: 'Genuine Leather Craft',
            desc: 'Ethically sourced full-grain hides finished in signature ivory, blush, and tan.',
          },
          {
            icon: Truck,
            title: 'Pan-India Shipping',
            desc: 'Tracked courier delivery across India with real-time order updates.',
          },
          {
            icon: ShieldCheck,
            title: 'UPI & Card Checkout',
            desc: 'Secure Razorpay payments and hassle-free returns.',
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

      {/* 9. Customer Reviews (Real DB-Backed Only) */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-beige-200 pb-4">
          <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
            Verified Voices
          </p>
          <h2 className="mt-1 text-3xl font-semibold text-espresso-900">Customer Reviews</h2>
        </div>

        {reviews.length === 0 ? (
          <EmptyState
            title="No Published Reviews Yet"
            description="Verified customer reviews will appear here as orders are delivered and reviewed."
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

      {/* 10. Instagram Showcase */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-beige-200 bg-ivory-50 p-8 text-center shadow-soft">
          <Instagram className="mx-auto h-6 w-6 text-leather-600" />
          <h2 className="mt-3 text-2xl font-semibold text-espresso-900">
            Follow @{instagramHandle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-espresso-700">
            Daily atelier stories, pastel leather styling, and direct Instagram shopping across India.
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
              Visit Instagram
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </section>

      {/* 11. Newsletter Subscription */}
      <section className="mx-auto mt-16 max-w-3xl px-4 text-center sm:px-6">
        <Card className="bg-beige-100/60 p-8 sm:p-10">
          <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
            Join the Atelier
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-espresso-900 sm:text-3xl">
            Receive New Collection Notes
          </h2>
          <p className="mt-2 text-sm text-espresso-700">
            Be the first to know about small-batch leather releases and restocks.
          </p>

          <form
            onSubmit={handleSubmit(onSubscribe)}
            className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
            noValidate
          >
            <div className="flex-1 text-left">
              <input
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                aria-label="Email address for newsletter"
                className="w-full rounded-xl border border-beige-200 bg-ivory-50 px-4 py-3 text-sm focus:border-leather-500 focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-pastel-terracotta">{errors.email.message}</p>
              )}
            </div>
            <Button type="submit" variant="editorial" size="lg" isLoading={subscribing}>
              Subscribe
            </Button>
          </form>
        </Card>
      </section>
    </div>
  );
}
