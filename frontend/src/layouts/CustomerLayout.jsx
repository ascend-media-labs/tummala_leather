import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronRight, Menu } from 'lucide-react';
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
  const navCategories = (homeData?.data?.categories || []).slice(0, 8);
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
    <div className="storefront-layout @container flex min-h-screen flex-col bg-ivory-100 text-espresso-900">
      {settings?.announcementBar?.isActive !== false && (
        <Link
          to={settings?.announcementBar?.link || '/shop'}
          className="block border-b border-beige-200 bg-espresso-900 px-2 py-1.5 text-center text-[clamp(8px,2.35vw,11px)] font-medium tracking-normal text-ivory-50 sm:px-3 sm:tracking-wider"
        >
          <span className="storefront-width block text-balance">
            {settings?.announcementBar?.text ||
              'TIMELESS ARTISTRY IN LEATHER • PAN-INDIA SHIPPING • UPI & CARD PAYMENTS'}
          </span>
        </Link>
      )}

      <header className="storefront-header fixed inset-x-0 top-0 z-40 border-b border-beige-200 bg-ivory-50 md:sticky md:bg-ivory-50/95 md:backdrop-blur-md">
        <div className="storefront-width flex items-center justify-between gap-2 max-md:h-full md:py-3.5">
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

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="left"
        title="Tummala Atelier"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C463A]">
            <div className="flex items-center gap-3">
              <Link
                to="/faq"
                onClick={() => setMobileOpen(false)}
                className="font-medium hover:text-[#241611]"
              >
                FAQ
              </Link>
              <span aria-hidden="true" className="opacity-40">•</span>
              <Link
                to="/policies/returns"
                onClick={() => setMobileOpen(false)}
                className="font-medium hover:text-[#241611]"
              >
                Returns
              </Link>
              <span aria-hidden="true" className="opacity-40">•</span>
              <Link
                to="/policies/shipping"
                onClick={() => setMobileOpen(false)}
                className="font-medium hover:text-[#241611]"
              >
                Shipping
              </Link>
            </div>
            <span className="text-[10px] uppercase tracking-wider text-[#8C5F44]">
              Handcrafted India
            </span>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Primary Navigation */}
          <div>
            <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C5F44]">
              Explore
            </p>
            <nav className="flex flex-col gap-1.5">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? 'border border-[#4F240B] bg-gradient-to-r from-[#3A1D0E] via-[#4F240B] to-[#3A1D0E] text-[#FBF5EE] outline-dashed outline-1 outline-[#F7E7D4]/60 -outline-offset-[3px]'
                        : 'text-[#241611] hover:bg-[#FAF4EC]'
                    }`
                  }
                >
                  <span>{link.label}</span>
                  <ChevronRight className="h-4 w-4 opacity-60" />
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Shop by Category */}
          {navCategories.length > 0 && (
            <div className="border-t border-[#EFE6DA] pt-4">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C5F44]">
                  Collections
                </p>
                <Link
                  to="/shop"
                  onClick={() => setMobileOpen(false)}
                  className="text-[11px] font-medium text-[#7A4928] underline underline-offset-4"
                >
                  View All
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {navCategories.map((cat) => (
                  <Link
                    key={cat._id || cat.slug}
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full border border-[#DFD2C3] bg-[#FAF6F0] px-3 py-1.5 text-xs font-medium text-[#241611] transition-colors hover:border-[#8A4820] hover:bg-white"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions: Wishlist, Bag, Account / Orders */}
          <div className="border-t border-[#EFE6DA] pt-4">
            <p className="mb-2.5 px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C5F44]">
              Your Atelier
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/wishlist"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl border border-[#E6D9CA] bg-[#FAF6F0] px-3 py-2.5 text-xs font-medium text-[#241611] hover:border-[#8A4820]"
              >
                <span className="inline-flex items-center gap-2">
                  <LeatherIcon name="wishlist" className="h-4 w-4" />
                  Wishlist
                </span>
                {wishlistCount > 0 && (
                  <span className="rounded-full bg-[#3A1D0E] px-1.5 py-0.5 text-[10px] font-semibold text-[#FBF5EE]">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCartOpen(true);
                }}
                className="flex items-center justify-between rounded-xl border border-[#E6D9CA] bg-[#FAF6F0] px-3 py-2.5 text-xs font-medium text-[#241611] hover:border-[#8A4820]"
              >
                <span className="inline-flex items-center gap-2">
                  <LeatherIcon name="cart" className="h-4 w-4" />
                  Bag
                </span>
                {cartCount > 0 && (
                  <span className="rounded-full bg-[#3A1D0E] px-1.5 py-0.5 text-[10px] font-semibold text-[#FBF5EE]">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            {isAuthenticated ? (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl border border-[#E6D9CA] bg-white px-3 py-2.5 text-xs font-medium text-[#241611] hover:border-[#8A4820]"
                >
                  <LeatherIcon name="account" className="h-4 w-4" />
                  <span className="truncate">{user?.name?.split(' ')[0] || 'Profile'}</span>
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#E6D9CA] bg-white px-3 py-2.5 text-xs font-medium text-[#241611] hover:border-[#8A4820]"
                >
                  <span>My Orders</span>
                  <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                </Link>
              </div>
            ) : (
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-[#4F240B] bg-[#3A1D0E] px-3 py-2.5 text-xs font-semibold text-[#FBF5EE]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-xs font-semibold text-[#241611]"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </Drawer>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

      <main className="storefront-width flex-1">
        <Outlet />
      </main>

      <FloatingWhatsApp
        inlineOnMobile={
          location.pathname.startsWith('/payment-pending/') ||
          location.pathname.startsWith('/order-confirmation/')
        }
      />
      <CookieConsentBanner />

      <StorefrontFooter settings={settings} />
    </div>
  );
}
