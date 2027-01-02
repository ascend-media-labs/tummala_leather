import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { useSelector } from 'react-redux';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Truck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApi.js';
import { useGetMyNotificationsQuery } from '../features/customer/orderApi.js';
import SeoHead from '../components/common/SeoHead.jsx';

export default function AccountLayout() {
  const copy = useStoreCopy('AccountLayout');
  const ACCOUNT_LINKS = [
    { to: '/account/profile', label: copy.myProfile, icon: User },
    { to: '/account/addresses', label: copy.savedAddresses, icon: MapPin },
    { to: '/account/orders', label: copy.myOrders, icon: Package },
    { to: '/account/track', label: copy.orderTracking, icon: Truck },
    { to: '/account/wishlist', label: copy.wishlist, icon: Heart },
    { to: '/account/notifications', label: copy.notifications, icon: Bell },
    { to: '/account/returns', label: copy.returnsRefunds, icon: RotateCcw },
    { to: '/account/security', label: copy.changePassword, icon: KeyRound },
  ];

  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const [logoutUser] = useLogoutUserMutation();
  const { data: notifData } = useGetMyNotificationsQuery();
  const unreadCount = notifData?.data?.unreadCount || 0;

  const handleLogout = async () => {
    await logoutUser().unwrap();
    toast.success('Signed out');
    navigate('/', { replace: true });
  };

  const initials = (user?.name || 'TG')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="py-6 sm:py-8">
      <SeoHead title="My Account — Tummala Group" noindex />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6D9CA] bg-gradient-to-r from-[#FAF4EC] via-[#F6ECE0] to-[#EFE2D2] p-4 sm:px-7 sm:py-5">
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#241611] font-serif text-sm font-semibold tracking-wider text-[#F7F1E7] shadow-xs sm:h-12 sm:w-12 sm:text-base">
            {initials || 'TG'}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C5F44]">
              {copy.customerAccount}
            </p>
            <h1 className="mt-0.5 truncate font-serif text-xl font-semibold text-[#1E140F] sm:text-3xl">
              {copy.hello} {user?.name || 'Valued Guest'}
            </h1>
            {user?.email && (
              <p className="mt-0.5 truncate text-xs text-[#5C463A]">{user.email}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-full border border-[#3D281F]/20 bg-white/85 px-4 py-2 text-xs font-medium text-[#241611] shadow-xs transition-colors hover:bg-[#241611] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          {copy.signOut}
        </button>
      </div>

      {/* Mobile horizontal navigation */}
      <nav
        aria-label="Account sections mobile"
        className="mb-6 flex gap-2 overflow-x-auto pb-2 lg:hidden"
      >
        {ACCOUNT_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium ${
                  isActive
                    ? 'border-espresso-900 bg-espresso-900 text-ivory-50'
                    : 'border-beige-200 bg-ivory-50 text-espresso-800'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Desktop sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <nav
            aria-label="Account navigation"
            className="sticky top-24 space-y-1 rounded-2xl border border-[#E6D9CA] bg-[#FAF6F0] p-3 shadow-soft"
          >
            {ACCOUNT_LINKS.map((item) => {
              const Icon = item.icon;
              const isNotif = item.to === '/account/notifications';
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#241611] text-[#F7F1E7] shadow-xs'
                        : 'text-[#4A372D] hover:bg-[#EFE2D2]/70 hover:text-[#1E140F]'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {isNotif && unreadCount > 0 && (
                    <span className="rounded-full bg-leather-600 px-2 py-0.5 text-[10px] font-semibold text-ivory-50">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
