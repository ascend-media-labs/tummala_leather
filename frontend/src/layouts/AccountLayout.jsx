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

  return (
    <div className="py-8">
      <SeoHead title="My Account — Tummala Group" noindex />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-beige-200 pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
            {copy.customerAccount}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-espresso-900">
            {copy.hello} {user?.name || 'Valued Guest'}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-beige-200 bg-ivory-50 px-4 py-2 text-xs font-medium text-espresso-800 hover:bg-beige-100"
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
            className="sticky top-24 space-y-1 rounded-2xl border border-beige-200 bg-ivory-50 p-3 shadow-soft"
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
                        ? 'bg-espresso-900 text-ivory-50 shadow-card'
                        : 'text-espresso-700 hover:bg-beige-100 hover:text-espresso-900'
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
