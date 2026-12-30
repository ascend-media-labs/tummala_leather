import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Search, ShoppingBag, User } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo.jsx';
import Drawer from '../components/common/Drawer.jsx';
import SearchOverlay from '../components/customer/SearchOverlay.jsx';
import CartDrawer from '../components/customer/CartDrawer.jsx';
import FloatingWhatsApp from '../components/customer/FloatingWhatsApp.jsx';
import CookieConsentBanner from '../components/customer/CookieConsentBanner.jsx';
import { selectCurrentUser, selectIsAuthenticated } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApi.js';
import { selectGuestCartCount } from '../features/customer/guestCartSlice.js';
import { useGetCartQuery } from '../features/customer/catalogApi.js';
import { useGetHomepageDataQuery } from '../features/customer/storefrontApi.js';
import { captureUtmFromUrl } from '../utils/utm.js';

const navLinks = [
  { to: '/', label: 'Featured' },
  { to: '/shop', label: 'Shop' },
  { to: '/size-guide', label: 'Size Guide' },
  { to: '/track-order', label: 'Track Order' },
];

export default function CustomerLayout() {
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
    <div className="flex min-h-screen flex-col bg-ivory-100 text-espresso-900">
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

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="left"
        title="Menu"
      >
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

      <footer className="border-t border-beige-200 bg-beige-100/70">
        <div className="storefront-width grid gap-6 py-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-espresso-700">
              {settings?.footerContent?.description ||
                'Masterfully handcrafted pastel and classic leather goods designed for modern everyday living across India.'}
            </p>
          </div>
          <div>
            <h4 className="text-base font-semibold text-espresso-900">Customer Care</h4>
            <ul className="mt-3 space-y-2 text-sm text-espresso-700">
              <li>
                <Link to="/size-guide" className="hover:text-leather-600">
                  Size Guide
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-leather-600">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="hover:text-leather-600">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/returns-policy" className="hover:text-leather-600">
                  Returns & Refunds
                </Link>
              </li>
              <li>
                <Link to="/cancellation-policy" className="hover:text-leather-600">
                  Cancellation Policy
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-leather-600">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/cookie-policy" className="hover:text-leather-600">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-leather-600">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy-center" className="hover:text-leather-600">
                  Privacy & Consent Center
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-base font-semibold text-espresso-900">Atelier</h4>
            <ul className="mt-3 space-y-2 text-sm text-espresso-700">
              <li>
                <Link to="/faqs" className="hover:text-leather-600">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-leather-600">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-leather-600">
                  Contact Us
                </Link>
              </li>
              <li>
                <a
                  href={settings?.socialLinks?.instagramUrl || 'https://instagram.com/tummalagroup'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-leather-600"
                >
                  Instagram
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-beige-200 py-4 text-center text-xs text-espresso-700">
          © {new Date().getFullYear()}{' '}
          {settings?.footerContent?.copyrightText || 'Tummala Group. All rights reserved.'}
        </div>
      </footer>
    </div>
  );
}
