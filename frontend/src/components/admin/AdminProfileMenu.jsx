import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, Settings, Store } from 'lucide-react';

export default function AdminProfileMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-beige-200 bg-ivory-50 py-1.5 pl-2 pr-3 text-xs font-medium text-espresso-900 hover:bg-beige-100"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-espresso-900 text-[11px] font-semibold text-ivory-50">
          {(user?.name || 'A')[0].toUpperCase()}
        </span>
        <span className="hidden sm:inline">{user?.name || 'Admin'}</span>
        <ChevronDown className="h-3.5 w-3.5 text-espresso-700" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border border-beige-200 bg-ivory-50 p-2 shadow-soft">
            <div className="border-b border-beige-200 px-3 py-2">
              <p className="truncate text-xs font-semibold text-espresso-900">{user?.name}</p>
              <p className="truncate text-[11px] text-espresso-700">
                {user?.email} • {user?.role}
              </p>
            </div>
            <div className="py-1">
              <Link
                to="/admin/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-espresso-800 hover:bg-beige-100"
              >
                <Settings className="h-3.5 w-3.5" />
                Store Settings
              </Link>
              <Link
                to="/"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-espresso-800 hover:bg-beige-100"
              >
                <Store className="h-3.5 w-3.5" />
                View Storefront
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-pastel-terracotta hover:bg-beige-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
