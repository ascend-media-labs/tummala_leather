import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import emblem from '../../assets/tummala-logo.svg';

// https://commons.wikimedia.org/wiki/File:Instagram_logo_2022.svg
import instagram from '../../assets/instagram-icon.svg';
// Other brand artwork from https://github.com/gilbarbara/logos
import facebook from '../../assets/facebook.svg';
import youtube from '../../assets/youtube-icon.svg';
import whatsapp from '../../assets/whatsapp-icon.svg';
import gmail from '../../assets/google-gmail.svg';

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
    [copy.instagram, social.instagramUrl ?? 'https://instagram.com/tummalagroup', instagram],
    ['Facebook', social.facebookUrl, facebook],
    ['YouTube', social.youtubeUrl, youtube],
    ['WhatsApp', number && 'https://wa.me/' + number, whatsapp],
  ].filter(([, url]) => /^https?:\/\//i.test(url));
  links.push([
    'Email',
    'mailto:' + (settings?.contactInfo?.email || 'support@tummalagroup.com'),
    gmail,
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
              {links.map(([label, href, icon]) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  title={label}
                  target={href.startsWith('mailto:') ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="grid size-11 place-items-center rounded-full motion-safe:transition-transform motion-safe:hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2b694]"
                >
                  <img src={icon} alt="" className="size-8 object-contain" />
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
