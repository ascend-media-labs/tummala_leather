import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Heart, KeyRound, LogOut, MapPin, Package, RotateCcw, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLogoutUserMutation } from '../features/auth/authApi.js';
import { useGetMyNotificationsQuery } from '../features/customer/orderApi.js';
import SeoHead from '../components/common/SeoHead.jsx';

export default function AccountLayout() {
  const copy = useStoreCopy('AccountLayout');
  const ACCOUNT_LINKS = [
    { to: '/account/profile', label: copy.myProfile, icon: User },
    { to: '/account/addresses', label: copy.savedAddresses, icon: MapPin },
    { to: '/account/orders', label: copy.myOrders, icon: Package },
    { to: '/account/wishlist', label: copy.wishlist, icon: Heart },
    { to: '/account/notifications', label: copy.notifications, icon: Bell },
    { to: '/account/returns', label: copy.returnsRefunds, icon: RotateCcw },
    { to: '/account/security', label: copy.changePassword, icon: KeyRound },
  ];

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [logoutUser] = useLogoutUserMutation();
  const { data: notifData } = useGetMyNotificationsQuery();
  const unreadCount = notifData?.data?.unreadCount || 0;

  const handleLogout = async () => {
    await logoutUser().unwrap();
    toast.success('Signed out');
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto grid max-w-[1260px] grid-cols-1 items-start gap-4 py-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:pb-16">
      <SeoHead title="My Account — Tummala Group" noindex />
      <aside className="account-panel flex items-center justify-between gap-2 px-4 py-3 lg:sticky lg:top-24 lg:block lg:py-5">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-leather-600 lg:ml-4">
            My Account
          </span>
          <select
            aria-label="Account section"
            value={pathname.replace(/\/$/, '')}
            onChange={(event) => navigate(event.target.value)}
            className="block max-w-full bg-transparent py-1 text-sm font-semibold lg:hidden"
          >
            {ACCOUNT_LINKS.map(({ to, label }) => (
              <option key={to} value={to}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <nav aria-label="Account navigation" className="mt-3 hidden space-y-1 lg:block">
          {ACCOUNT_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-full px-4 py-3 text-[13px] font-semibold transition-colors ${
                  isActive ? 'bg-[#492914] text-white' : 'text-[#55463C] hover:bg-[#F9F5F1]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} className={isActive ? 'text-[#F1C99E]' : 'text-[#907E71]'} />
                  {label}
                  {to === '/account/notifications' && unreadCount > 0 ? (
                    <span className="ml-auto text-xs">{unreadCount}</span>
                  ) : (
                    isActive && <span className="ml-auto size-2 rounded-full bg-[#E9B176]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="shrink-0 lg:mt-4 lg:border-t lg:border-[#EFEAE5] lg:pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-full py-1.5 text-xs font-semibold text-[#A23B29] hover:bg-red-50 lg:justify-start lg:border lg:border-[#EED6CF] lg:px-4 lg:py-3"
          >
            <LogOut size={15} />
            {copy.signOut}
          </button>
        </div>
      </aside>
      <div className="account-panel account-content min-w-0 p-4 sm:p-7 xl:p-8">
        <Outlet />
      </div>
    </div>
  );
}
