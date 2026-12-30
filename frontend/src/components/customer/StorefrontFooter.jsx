import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { ArrowUp, ArrowUpRight, Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';
import emblem from '../../assets/tummala-logo.svg';

export default function StorefrontFooter({ settings }) {
  const copy = useStoreCopy('StorefrontFooter');
  const groups = [
    {
      title: copy.atelier,
      links: [
        [copy.shopAll, copy.routeShop],
        [copy.aboutUs, copy.routeAbout],
        [copy.contactUs, copy.routeContact],
        [copy.faqs, copy.routeFaqs],
      ],
    },
    {
      title: copy.customerCare,
      links: [
        [copy.trackOrder, copy.routeTrackOrder],
        [copy.sizeGuide, copy.routeSizeGuide],
        [copy.shippingPolicy, copy.routeShippingPolicy],
        [copy.returnsRefunds, copy.routeReturnsPolicy],
        [copy.cancellationPolicy, copy.routeCancellationPolicy],
      ],
    },
    {
      title: copy.legal,
      links: [
        [copy.privacyPolicy, copy.routePrivacyPolicy],
        [copy.cookiePolicy, copy.routeCookiePolicy],
        [copy.termsOfService, copy.routeTerms],
        [copy.privacyConsentCenter, copy.routePrivacyCenter],
      ],
    },
  ];

  const content = settings?.footerContent;
  return (
    <footer className="bg-[var(--store-footer)] text-[#f7f1e7]">
      <div className="storefront-width">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 pt-10 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1.2fr_1.1fr] lg:gap-10 lg:pt-16">
          <div className="col-span-full lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-4">
              <img
                src={settings?.logo?.url || emblem}
                alt={copy.altTummala}
                className={
                  settings?.logo?.url ? 'size-12 object-contain' : 'size-12 brightness-0 invert'
                }
              />
              <span className="font-serif text-2xl">{copy.leatherAtelier}</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-[#c7c0b7]">
              {content?.description ||
                'Handcrafted leather goods for everyday life, from work bags to weekend companions.'}
            </p>
            <a
              href={settings?.socialLinks?.instagramUrl || 'https://instagram.com/tummalagroup'}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-5 inline-flex items-center gap-2 border-b border-[#bfa687]/60 pb-1 text-sm hover:no-underline"
            >
              <Instagram size={16} aria-hidden="true" />
              {copy.instagram}
              <ArrowUpRight
                size={15}
                aria-hidden="true"
                className="motion-safe:transition-transform group-hover:translate-x-0.5"
              />
            </a>
          </div>

          {groups.map(({ title, links }) => (
            <nav
              key={title}
              aria-label={title}
              className="first-of-type:col-span-full sm:first-of-type:col-span-1"
            >
              <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d2b694]">
                {title}
              </h2>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2.5 text-[13px] leading-5 text-[#ddd7cf] sm:flex-col sm:text-sm">
                {links.map(([label, to]) => (
                  <li key={to} className={links === groups[0].links ? 'w-auto' : 'w-full'}>
                    <Link to={to} className="transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 1000 132"
          className="my-8 w-full fill-[var(--store-wordmark)] font-serif lg:my-11"
        >
          <text x="0" y="110" fontSize="130" textLength="998" lengthAdjust="spacing">
            {copy.tummala}
          </text>
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/20 py-6 pr-16 text-xs leading-5 text-[#c7c0b7] min-[1420px]:pr-0">
          <p>
            &copy; {new Date().getFullYear()}{' '}
            {content?.copyrightText || 'Tummala Group. All rights reserved.'}
          </p>
          <button
            type="button"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }
            className="inline-flex cursor-pointer items-center gap-2 py-1 text-[#f7f1e7]"
          >
            {copy.backToTop} <ArrowUp size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
