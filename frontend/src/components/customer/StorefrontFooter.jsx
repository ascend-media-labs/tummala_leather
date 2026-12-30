import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { ArrowUp, Facebook, Instagram, Mail, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import emblem from '../../assets/tummala-logo.svg';

function WhatsAppIcon(props) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M3 21l1.35-4.6A9 9 0 1 1 7.6 19.65Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M8.5 7.2c.4-.3 1-.2 1.2.3l1.1 2.3c.2.4-.1.8-.9 1.6.7 1.4 1.6 2.2 3.1 2.9l1-1.2c.2-.2.5-.3.8-.1l2.1 1c.6.3.3 1.4-.2 2-1 1.2-2.5 1.1-4.5.1-2.2-1.1-4-3.2-4.8-5.2-.6-1.6 0-3 1.1-3.7Z"
      />
    </svg>
  );
}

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
  const social = settings?.socialLinks || {};
  const number = social.whatsappNumber?.replace(/\D/g, '');
  const links = [
    [copy.instagram, social.instagramUrl ?? 'https://instagram.com/tummalagroup', Instagram],
    ['Facebook', social.facebookUrl, Facebook],
    ['YouTube', social.youtubeUrl, Youtube],
    ['WhatsApp', number && 'https://wa.me/' + number, WhatsAppIcon],
  ].filter(([, url]) => /^https?:\/\//i.test(url));
  links.push([
    'Email',
    'mailto:' + (settings?.contactInfo?.email || 'support@tummalagroup.com'),
    Mail,
  ]);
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
            <div className="mt-5 flex flex-wrap gap-2.5">
              {links.map(([label, href, Icon]) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  title={label}
                  target={href.startsWith('mailto:') ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="grid size-11 place-items-center rounded-full border border-[#d2b694]/45 text-[#f1dbbd] transition-colors hover:border-[#d2b694] hover:bg-[#d2b694] hover:text-stone-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2b694]"
                >
                  <Icon className="size-5" aria-hidden="true" />
                </a>
              ))}
            </div>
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
