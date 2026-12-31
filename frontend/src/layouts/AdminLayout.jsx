import { useState } from 'react';
import { useSelector } from 'react-redux';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Banknote,
  BarChart3,
  Bell,
  Box,
  CreditCard,
  FileText,
  FolderTree,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Ruler,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../components/BrandLogo.jsx';
import SeoHead from '../components/common/SeoHead.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import AdminNotificationsPanel from '../components/admin/AdminNotificationsPanel.jsx';
import AdminProfileMenu from '../components/admin/AdminProfileMenu.jsx';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApi.js';

const SIDEBAR_GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/analytics', label: 'Sales & Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', icon: ShoppingBag },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/size-charts', label: 'Size Charts', icon: Ruler },
      { to: '/admin/inventory', label: 'Inventory', icon: Box },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: Package },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/admin/shipments', label: 'Shipping', icon: Truck },
      { to: '/admin/returns', label: 'Returns', icon: RotateCcw },
      { to: '/admin/refunds', label: 'Refunds', icon: Banknote },
    ],
  },
  {
    title: 'Growth & Content',
    items: [
      { to: '/admin/coupons', label: 'Coupons', icon: Tag },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
      { to: '/admin/marketing', label: 'Marketing', icon: Megaphone },
      { to: '/admin/storefront', label: 'Storefront Editor', icon: FileText },
      { to: '/admin/cms', label: 'CMS', icon: FileText },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/admin/notifications', label: 'Notifications', icon: Bell },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/roles', label: 'Roles & Permissions', icon: ShieldCheck },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
    ],
  },
];

function getBreadcrumbs(pathname) {
  const segment = pathname.replace(/^\/admin\/?/, '').split('/')[0];
  if (!segment) {
    return [{ label: 'Admin', to: '/admin' }, { label: 'Dashboard' }];
  }
  const label = segment
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return [{ label: 'Admin', to: '/admin' }, { label }];
}

function AdminLayoutInner() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(selectCurrentUser);
  const [logoutUser] = useLogoutUserMutation();

  const handleLogout = async () => {
    await logoutUser().unwrap();
    toast.success('Signed out of Admin Console');
    navigate('/admin/login', { replace: true });
  };

  const allNavItems = SIDEBAR_GROUPS.flatMap((g) =>
    g.items.map((item) => ({ ...item, group: g.title }))
  );
  const quickMatches = quickQuery.trim()
    ? allNavItems.filter((item) =>
        `${item.label} ${item.group}`.toLowerCase().includes(quickQuery.trim().toLowerCase())
      )
    : [];

  const breadcrumbs = getBreadcrumbs(location.pathname);

  return (
    <div className="admin-theme flex min-h-screen bg-ivory-100 text-espresso-900">
      <SeoHead title="Admin Console — Tummala Group" noindex />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between overflow-y-auto border-r border-[#2D231E] bg-[#18120F] text-[#EAE2D7] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between border-b border-[#2D231E] px-5 py-4">
            <div className="brightness-0 invert">
              <BrandLogo to="/admin" />
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-[#D8CEC1] hover:bg-[#2B211C] lg:hidden"
              aria-label="Close Sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-5 p-4">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9C8D82]">
                  {group.title}
                </p>
                <nav className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                            isActive
                              ? 'bg-[#8C5A3C] text-white shadow-sm'
                              : 'text-[#D6CCC0] hover:bg-[#261D18] hover:text-white'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[#2D231E] p-4">
          <div className="rounded-xl bg-[#241B17] px-3 py-2.5 text-[11px]">
            <p className="font-semibold text-[#F5EFE6]">{user?.name || 'Atelier Admin'}</p>
            <p className="mt-0.5 uppercase tracking-wider text-[#B67D58]">
              {String(user?.role || 'admin').replace(/_/g, ' ')}
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-beige-200 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-espresso-800 hover:bg-beige-100 lg:hidden"
              aria-label="Open Sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Breadcrumbs items={breadcrumbs} />
          </div>

          <div className="relative hidden max-w-xs flex-1 md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-espresso-600" />
              <input
                type="search"
                value={quickQuery}
                onFocus={() => setQuickOpen(true)}
                onBlur={() => setTimeout(() => setQuickOpen(false), 150)}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  setQuickOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickMatches[0]) {
                    navigate(quickMatches[0].to);
                    setQuickQuery('');
                    setQuickOpen(false);
                  }
                }}
                placeholder="Quick jump (orders, products, reports...)"
                className="w-full rounded-full border border-beige-200 bg-ivory-100 py-1.5 pl-9 pr-4 text-xs text-espresso-900 placeholder:text-espresso-600/70 focus:border-leather-500 focus:bg-white focus:outline-none"
              />
            </div>
            {quickOpen && quickMatches.length > 0 && (
              <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-beige-200 bg-white py-1 shadow-soft">
                {quickMatches.slice(0, 6).map((m) => (
                  <button
                    key={m.to}
                    type="button"
                    onMouseDown={() => {
                      navigate(m.to);
                      setQuickQuery('');
                      setQuickOpen(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-espresso-900 hover:bg-ivory-100"
                  >
                    <span className="font-medium">{m.label}</span>
                    <span className="text-[10px] uppercase tracking-wider text-espresso-600">
                      {m.group}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <AdminNotificationsPanel />
            <AdminProfileMenu user={user} onLogout={handleLogout} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayoutInner;
