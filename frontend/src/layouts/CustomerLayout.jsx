import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Search, ShoppingBag, User } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo.jsx';
import Drawer from '../components/common/Drawer.jsx';
import SearchOverlay from '../components/customer/SearchOverlay.jsx';
import CartDrawer from '../components/customer/CartDrawer.jsx';
import StorefrontFooter from '../components/customer/StorefrontFooter.jsx';
import FloatingWhatsApp from '../components/customer/FloatingWhatsApp.jsx';
import CookieConsentBanner from '../components/customer/CookieConsentBanner.jsx';
import { selectCurrentUser, selectIsAuthenticated } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApi.js';
import { selectGuestCartCount } from '../features/customer/guestCartSlice.js';
import { useGetCartQuery } from '../features/customer/catalogApi.js';
import { useGetHomepageDataQuery } from '../features/customer/storefrontApi.js';
import { captureUtmFromUrl } from '../utils/utm.js';

export default function CustomerLayout() {
  const copy = useStoreCopy('CustomerLayout');
  const navLinks = [
    { to: copy.routeValue, label: copy.featured },
    { to: copy.routeShop, label: copy.shop },
    { to: copy.routeSizeGuide, label: copy.sizeGuide },
    { to: copy.routeTrackOrder, label: copy.trackOrder },
  ];

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  const guestCount = useSelector(selectGuestCartCount);
  const { data: cartData } = useGetCartQuery(undefined, { skip: !isAuthenticated });
  const { data: homeData } = useGetHomepageDataQuery();
  const settings = homeData?.data?.settings;
  const cartCount = isAuthenticated ? cartData?.data?.itemCount || 0 : guestCount;
  const [logoutUser] = useLogoutUserMutation();

  useEffect(() => {
    captureUtmFromUrl(location.search);
  }, [location.search]);

  const handleLogout = async () => {
    await logoutUser().unwrap();
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <div className="@container flex min-h-screen flex-col bg-ivory-100 text-espresso-900">
      {settings?.announcementBar?.isActive !== false && (
        <Link
          to={settings?.announcementBar?.link || '/shop'}
          className="block border-b border-beige-200 bg-espresso-900 py-1.5 text-center text-[11px] font-medium tracking-wider text-ivory-50"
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

          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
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
              className="rounded-full p-1.5 text-espresso-800 transition-colors hover:bg-beige-100 sm:p-2"
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="hidden rounded-full p-2 text-espresso-800 transition-colors hover:bg-beige-100 sm:inline-flex"
            >
              <Heart className="h-5 w-5" />
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  aria-label="My Account"
                  className="inline-flex items-center gap-1.5 rounded-full bg-beige-100 px-3 py-1.5 text-xs font-medium text-espresso-900 hover:ring-1 hover:ring-ink"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign Out"
                  className="rounded-full p-2 text-espresso-800 transition-colors hover:bg-beige-100"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                aria-label="Account Sign In"
                className="rounded-full p-2 text-espresso-800 transition-colors hover:bg-beige-100"
              >
                <User className="h-5 w-5" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open Shopping Bag"
              className="relative rounded-full p-2 text-espresso-800 transition-colors hover:bg-beige-100"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-leather-600 px-1 text-[10px] font-semibold text-ivory-50">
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
