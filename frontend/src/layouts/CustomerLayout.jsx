import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import BrandLogo from '../components/BrandLogo.jsx';
import LeatherIcon from '../components/common/LeatherIcon.jsx';
import Drawer from '../components/common/Drawer.jsx';
import SearchOverlay from '../components/customer/SearchOverlay.jsx';
import CartDrawer from '../components/customer/CartDrawer.jsx';
import StorefrontFooter from '../components/customer/StorefrontFooter.jsx';
import FloatingWhatsApp from '../components/customer/FloatingWhatsApp.jsx';
import CookieConsentBanner from '../components/customer/CookieConsentBanner.jsx';
import { selectCurrentUser, selectIsAuthenticated } from '../features/auth/authSlice.js';
import { selectGuestCartCount } from '../features/customer/guestCartSlice.js';
import { useGetCartQuery, useGetWishlistQuery } from '../features/customer/catalogApi.js';
import { useGetHomepageDataQuery } from '../features/customer/storefrontApi.js';
import { captureUtmFromUrl } from '../utils/utm.js';

export default function CustomerLayout() {
  const copy = useStoreCopy('CustomerLayout');
  const navLinks = [
    { to: copy.routeValue, label: copy.featured },
    { to: copy.routeShop, label: copy.shop },
    { to: copy.routeAbout || '/about', label: copy.about || 'About' },
    { to: copy.routeContact || '/contact', label: copy.contact || 'Contact' },
  ];

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  const guestCount = useSelector(selectGuestCartCount);
  const { data: cartData } = useGetCartQuery(undefined, { skip: !isAuthenticated });
  const { data: wishlistData } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const { data: homeData } = useGetHomepageDataQuery();
  const settings = homeData?.data?.settings;
  const cartCount = isAuthenticated ? cartData?.data?.itemCount || 0 : guestCount;
  const wishlistCount = isAuthenticated ? wishlistData?.data?.items?.length || 0 : 0;

  const prefersReduced = useReducedMotion();
  const [cartDrop, setCartDrop] = useState(null);

  useEffect(() => {
    captureUtmFromUrl(location.search);
  }, [location.search]);

  useEffect(() => {
    let timer;
    const onCartAdded = (e) => {
      const key = Date.now();
      setCartDrop({ key, imageUrl: e.detail?.imageUrl || '' });
      clearTimeout(timer);
      timer = setTimeout(() => setCartDrop(null), 900);
    };
    window.addEventListener('tg:cart-added', onCartAdded);
    return () => {
      window.removeEventListener('tg:cart-added', onCartAdded);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="@container flex min-h-screen flex-col bg-ivory-100 text-espresso-900">
      {settings?.announcementBar?.isActive !== false && (
        <Link
          to={settings?.announcementBar?.link || '/shop'}
          className="block border-b border-beige-200 bg-espresso-900 px-3 py-1.5 text-center text-[10px] font-medium tracking-wider text-ivory-50 sm:text-[11px]"
        >
          <span className="storefront-width block">
            {settings?.announcementBar?.text ||
              'TIMELESS ARTISTRY IN LEATHER • PAN-INDIA SHIPPING • UPI & CARD PAYMENTS'}
          </span>
        </Link>
      )}

      <header className="sticky top-0 z-40 border-b border-beige-200 bg-ivory-50/95 backdrop-blur-md">
        <div className="storefront-width flex items-center justify-between gap-2 py-3 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1 text-espresso-800 hover:bg-beige-100 md:hidden sm:p-1.5"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo />
          </div>

          <nav aria-label="Main navigation" className="hidden items-center gap-5 md:flex lg:gap-8">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-leather-600 underline decoration-leather-400 underline-offset-8'
                      : 'text-espresso-700 hover:text-leather-600'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="rounded-full p-1.5 transition-transform hover:scale-105 hover:bg-[#FAF4EC] sm:p-2"
            >
              <LeatherIcon name="search" className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative hidden rounded-full p-1.5 transition-transform hover:scale-105 hover:bg-[#FAF4EC] sm:inline-flex sm:p-2"
            >
              <LeatherIcon name="wishlist" className="h-5 w-5 sm:h-6 sm:w-6" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso-900 px-1 text-[10px] font-semibold leading-none text-ivory-50">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <Link
                to="/profile"
                aria-label="My Account"
                className="inline-flex items-center gap-1.5 rounded-full border border-espresso-900/15 bg-[#FAF4EC] px-2.5 py-1 text-xs font-medium text-espresso-900 transition-colors hover:border-espresso-900"
              >
                <LeatherIcon name="account" className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                aria-label="Account Sign In"
                className="rounded-full p-1.5 transition-transform hover:scale-105 hover:bg-[#FAF4EC] sm:p-2"
              >
                <LeatherIcon name="account" className="h-5 w-5 sm:h-6 sm:w-6" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open Shopping Bag"
              className="group relative inline-flex items-center justify-center rounded-full p-1.5 text-espresso-900 transition-transform hover:scale-105 hover:bg-[#FAF4EC] sm:p-2"
            >
              {/* Dropping product thumbnail from top into the navbar trolley */}
              {!prefersReduced && (
                <AnimatePresence>
                  {cartDrop && (
                    <motion.span
                      key={`drop-${cartDrop.key}`}
                      aria-hidden="true"
                      initial={{ y: -36, scale: 0.95, opacity: 1, rotate: -10 }}
                      animate={{
                        y: [-36, -6, 3],
                        scale: [0.95, 0.85, 0.25],
                        opacity: [1, 1, 0],
                        rotate: [-10, 6, 0],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.48, ease: 'easeIn' }}
                      className="pointer-events-none absolute -top-1 left-1/2 z-30 -translate-x-1/2 overflow-hidden rounded-md border border-[#6B3312] bg-[#FAF4EC] shadow-md"
                    >
                      {cartDrop.imageUrl ? (
                        <img
                          src={cartDrop.imageUrl}
                          alt=""
                          className="h-6 w-6 object-cover"
                        />
                      ) : (
                        <span className="block h-4 w-4 bg-gradient-to-br from-[#F5D38A] to-[#C87D4B]" />
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              )}

              {/* Golden halo ring on catch */}
              {!prefersReduced && cartDrop && (
                <motion.span
                  key={`ring-${cartDrop.key}`}
                  aria-hidden="true"
                  initial={{ scale: 0.65, opacity: 0.85 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  transition={{ duration: 0.5, delay: 0.32, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-full border border-[#D4A373]"
                />
              )}

              <motion.span
                key={cartDrop ? `cart-${cartDrop.key}` : 'cart-idle'}
                animate={
                  !prefersReduced && cartDrop
                    ? { scale: [1, 1, 1.28, 0.9, 1.06, 1], rotate: [0, 0, -6, 4, 0, 0] }
                    : undefined
                }
                transition={{ duration: 0.55, delay: 0.26, ease: 'easeOut' }}
                className="inline-flex"
              >
                <LeatherIcon name="cart" className="h-5 w-5 sm:h-6 sm:w-6" />
              </motion.span>

              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={prefersReduced ? false : { scale: 0.6 }}
                  animate={{ scale: [0.6, 1.25, 1] }}
                  transition={{ duration: 0.3 }}
                  className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso-900 px-1 text-[10px] font-semibold leading-none text-ivory-50"
                >
                  {cartCount}
                </motion.span>
              )}
            </button>
          </div>
        </div>
      </header>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} side="left" title={copy.menu}>
        <nav className="flex flex-col gap-2">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `rounded-xl px-4 py-3 text-sm font-medium ${
                  isActive
                    ? 'bg-espresso-900 text-ivory-50'
                    : 'text-espresso-800 hover:bg-beige-100/60'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </Drawer>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

      <main className="storefront-width flex-1">
        <Outlet />
      </main>

      <FloatingWhatsApp />
      <CookieConsentBanner />

      <StorefrontFooter settings={settings} />
    </div>
  );
}
