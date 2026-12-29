import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

const SIGNATURE_COLLECTIONS = [
  {
    id: 'mens-collection',
    eyebrow: "Men's Collection",
    title: 'Tailored Carry & Wallets',
    subtitle: 'Full-grain briefcases, slim bifolds & hand-stitched dress belts',
    image: '/images/collections/mens-collection.jpg',
    to: '/shop?category=laptop-bags',
    count: '18 Pieces',
  },
  {
    id: 'womens-collection',
    eyebrow: "Women's Collection",
    title: 'Sculpted Handbags',
    subtitle: 'Structured dome bags, pastel totes & solid-brass clutches',
    image: '/images/collections/womens-collection.jpg',
    to: '/shop?category=leather-bags',
    count: '24 Pieces',
  },
  {
    id: 'travel-carry',
    eyebrow: 'Travel & Lounge',
    title: 'Weekenders & Footwear',
    subtitle: 'Cabin duffels, supple backpacks & hand-lasted leather loafers',
    image: '/images/collections/travel-carry-collection.jpg',
    to: '/shop?category=travel-bags',
    count: '16 Pieces',
  },
];

export default function SignatureCollectionsSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4 text-left">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-leather-500">
            Signature Collections
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso-900">
            Editorial Lookbook
          </h2>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-espresso-900 transition-colors hover:text-leather-600"
        >
          View All Collections
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {SIGNATURE_COLLECTIONS.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              to={item.to}
              className="group relative block aspect-[3/4] overflow-hidden rounded-3xl bg-beige-100 shadow-soft"
            >
              <img
                src={item.image}
                alt={item.eyebrow}
                loading="lazy"
                className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* Subtle editorial gradient overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E140F]/85 via-[#1E140F]/20 to-transparent transition-opacity duration-300 group-hover:from-[#1E140F]/90"
              />

              {/* Top-right piece count pill */}
              <span className="absolute right-4 top-4 rounded-full border border-ivory-100/25 bg-[#1E140F]/55 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory-50 backdrop-blur-sm">
                {item.count}
              </span>

              {/* Animated bottom text overlay */}
              <div className="absolute inset-x-0 bottom-0 p-6 text-left">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-pastel-honey">
                  {item.eyebrow}
                </p>
                <h3 className="mt-1 font-serif text-2xl font-medium text-ivory-50">
                  {item.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ivory-100/85">
                  {item.subtitle}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 border-b border-ivory-100/60 pb-0.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory-50 transition-all duration-300 group-hover:gap-2.5 group-hover:border-ivory-50">
                  Explore
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
