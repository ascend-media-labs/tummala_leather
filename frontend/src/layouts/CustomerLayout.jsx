import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { useEffect, useState } from 'react';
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
    { to: copy.routeTrackOrder, label: copy.trackOrder },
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

  useEffect(() => {
    captureUtmFromUrl(location.search);
  }, [location.search]);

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
              className="group relative inline-flex items-center gap-1.5 rounded-full border border-espresso-900/15 bg-[#FAF4EC] px-2.5 py-1 text-espresso-900 shadow-xs transition-all duration-200 hover:border-espresso-900 hover:bg-espresso-900 hover:text-ivory-50 sm:px-3"
            >
              <LeatherIcon name="cart" className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="hidden text-xs font-medium tracking-wide sm:inline">Bag</span>
              {cartCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso-900 px-1.5 text-[10px] font-semibold leading-none text-ivory-50 transition-colors group-hover:bg-ivory-50 group-hover:text-espresso-900">
                  {cartCount}
                </span>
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
