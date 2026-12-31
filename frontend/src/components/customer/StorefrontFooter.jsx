import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Instagram,
  Facebook,
  Youtube,
  MessageCircle,
  Mail,
  Phone,
  ShieldCheck,
  Truck,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useSubscribeNewsletterMutation } from '../../features/customer/storefrontApi.js';
import emblem from '../../assets/tummala-logo.svg';

const SHOP_LINKS = [
  ['Leather Footwear', '/shop?category=leather-footwear'],
  ['Leather Handbags', '/shop?category=leather-bags'],
  ['Leather Wallets', '/shop?category=leather-wallets'],
  ['Leather Belts', '/shop?category=leather-belts'],
  ['Laptop Bags', '/shop?category=laptop-bags'],
  ['Travel Bags', '/shop?category=travel-bags'],
  ['Leather Jackets', '/shop?category=leather-jackets'],
];

const PAYMENT_BADGES = [
  { label: 'VISA', className: 'text-[#1A1F71] font-extrabold italic tracking-tight' },
  { label: 'Mastercard', className: 'text-[#EB001B] font-bold' },
  { label: 'AMEX', className: 'text-[#006FCF] font-extrabold tracking-tight' },
  { label: 'UPI', className: 'text-[#097939] font-extrabold italic' },
  { label: 'G Pay', className: 'text-[#3C4043] font-semibold' },
  { label: 'Pay', prefix: ' ', className: 'text-[#111111] font-semibold' },
];

export default function StorefrontFooter({ settings }) {
  const copy = useStoreCopy('StorefrontFooter');
  const [email, setEmail] = useState('');
  const [subscribeNewsletter, { isLoading: subscribing }] = useSubscribeNewsletterMutation();

  const content = settings?.footerContent;
  const social = settings?.socialLinks || {};
  const contact = settings?.contactInfo || {};
  const number = social.whatsappNumber?.replace(/\D/g, '');

  const socialItems = [
    {
      label: copy.instagram,
      href: social.instagramUrl || 'https://instagram.com/tummalagroup',
      Icon: Instagram,
    },
    { label: 'Facebook', href: social.facebookUrl, Icon: Facebook },
    { label: 'YouTube', href: social.youtubeUrl, Icon: Youtube },
    {
      label: 'WhatsApp',
      href: number ? `https://wa.me/${number}` : null,
      Icon: MessageCircle,
    },
  ].filter((item) => /^https?:\/\//i.test(item.href || ''));

  const helpLinks = [
    [copy.sizeGuide || 'Size Guide', copy.routeSizeGuide || '/size-guide'],
    [copy.trackOrder || 'Track Order', copy.routeTrackOrder || '/track-order'],
    [copy.shippingPolicy || 'Shipping & Delivery', copy.routeShippingPolicy || '/policies/shipping'],
    [copy.returnsRefunds || 'Returns & Exchanges', copy.routeReturnsPolicy || '/policies/returns'],
    [copy.aboutUs || 'Care & Maintenance', copy.routeAbout || '/about'],
    [copy.faqs || 'FAQs', copy.routeFaqs || '/faq'],
    [copy.contactUs || 'Contact Us', copy.routeContact || '/contact'],
  ];

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    try {
      await subscribeNewsletter({ email: trimmed, source: 'footer' }).unwrap();
      toast.success('Subscribed to Tummala Leather Atelier updates');
      setEmail('');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to subscribe right now');
    }
  };

  return (
    <footer className="relative overflow-hidden border-t border-[#E6D9CA] bg-[#F8EDE0] text-[#241611]">
      {/* Sunlit architectural atelier backdrop with briefcase, belt & fluted wood */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-bottom bg-no-repeat"
        style={{ backgroundImage: 'url("/images/hero/footer-atelier-bg.jpg")' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#F8EDE0]/82 lg:bg-gradient-to-r lg:from-transparent lg:via-[#F8EDE0]/55 lg:to-transparent"
      />

      <div className="storefront-width relative z-10 py-10 sm:py-12 lg:pl-36 lg:pr-10 lg:pt-14 lg:pb-10 xl:pl-48 xl:pr-14">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.4fr] lg:gap-10">
          {/* Brand Column */}
          <div>
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src={settings?.logo?.url || emblem}
                alt={copy.altTummala}
                className="h-11 w-11 object-contain"
              />
              <div>
                <span className="block font-serif text-xl font-bold tracking-[0.14em] text-[#1E140F]">
                  {copy.tummala}
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-[#5C463A]">
                  {copy.leatherAtelier}
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#4A372D]">
              {content?.description ||
                'Premium, handcrafted leather goods for everyday elegance. Designed for comfort, built for a lifetime.'}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {socialItems.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  title={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#3D281F]/30 bg-white/50 text-[#241611] transition-colors hover:border-[#241611] hover:bg-[#241611] hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* SHOP Column */}
          <nav aria-label="Shop categories">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1E140F]">
              Shop
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4A372D]">
              {SHOP_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="transition-colors hover:text-[#1E140F]">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* HELP Column */}
          <nav aria-label="Help and support">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1E140F]">
              Help
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4A372D]">
              {helpLinks.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="transition-colors hover:text-[#1E140F]">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* STAY IN THE LOOP Column */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1E140F]">
              Stay in the Loop
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4A372D]">
              Get updates on new arrivals, exclusive offers and special collections.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-4 flex items-center rounded-full border border-[#3D281F]/25 bg-white/80 p-1 pl-4 shadow-xs focus-within:border-[#241611]"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Enter your email for newsletter"
                className="min-w-0 flex-1 bg-transparent text-sm text-[#1E140F] placeholder:text-[#7A665B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                aria-label="Subscribe"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#241611] text-white transition-colors hover:bg-[#3D281F] disabled:opacity-60"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 space-y-2 border-t border-[#3D281F]/15 pt-4 text-sm text-[#3D281F]">
              <a
                href={`tel:${(contact.phone || '+91 98765 43210').replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 hover:text-[#1E140F]"
              >
                <Phone className="h-4 w-4 text-[#5C463A]" />
                <span>{contact.phone || '+91 98765 43210'}</span>
              </a>
              <a
                href={`mailto:${contact.email || 'support@tummalagroup.com'}`}
                className="flex items-center gap-2.5 break-all hover:text-[#1E140F]"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#5C463A]" />
                <span>{contact.email || 'support@tummalagroup.com'}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Trust Strip Row */}
        <div className="mt-10 grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[#3D281F]/20">
          <div className="flex items-center justify-center gap-2.5 px-3 text-left">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-6 w-6 shrink-0 text-[#3D281F]"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 4c1.5 1.5 8.5 1.5 10 0l2 3-2 4 2 6-3 3c-2-1.5-6-1.5-8 0l-3-3 2-6-2-4 2-3z"
              />
            </svg>
            <span className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-[#241611]">
              Premium
              <br />
              Genuine Leather
            </span>
          </div>

          <div className="flex items-center justify-center gap-2.5 px-3 text-left">
            <Truck className="h-6 w-6 shrink-0 stroke-[1.6] text-[#3D281F]" />
            <span className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-[#241611]">
              Pan-India
              <br />
              Delivery
            </span>
          </div>

          <div className="flex items-center justify-center gap-2.5 px-3 text-left">
            <RotateCcw className="h-6 w-6 shrink-0 stroke-[1.6] text-[#3D281F]" />
            <span className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-[#241611]">
              Easy
              <br />
              Returns
            </span>
          </div>

          <div className="flex items-center justify-center gap-2.5 px-3 text-left">
            <ShieldCheck className="h-6 w-6 shrink-0 stroke-[1.6] text-[#3D281F]" />
            <span className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-[#241611]">
              Secure
              <br />
              Payments
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Espresso Bar */}
      <div className="relative z-10 bg-[#321C13] text-[#EFE6DC]">
        <div className="storefront-width flex flex-col items-center justify-between gap-3 py-4 text-xs sm:flex-row">
          <p className="text-center sm:text-left">
            &copy; {new Date().getFullYear()}{' '}
            {content?.copyrightText || 'Tummala Leather Atelier. All Rights Reserved.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[#D5C9BC]">
            <Link to={copy.routeTerms || '/policies/terms'} className="hover:text-white">
              {copy.termsOfService || 'Terms & Conditions'}
            </Link>
            <span aria-hidden="true" className="opacity-40">
              |
            </span>
            <Link to={copy.routePrivacyPolicy || '/policies/privacy'} className="hover:text-white">
              {copy.privacyPolicy || 'Privacy Policy'}
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {PAYMENT_BADGES.map((badge) => (
              <span
                key={badge.label}
                className={`inline-flex h-6 items-center rounded bg-white px-2 text-[10px] shadow-xs ${badge.className}`}
              >
                {badge.prefix || ''}
                {badge.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
