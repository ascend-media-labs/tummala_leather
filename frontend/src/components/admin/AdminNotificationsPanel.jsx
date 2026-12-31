import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import {
  useGetAdminNotificationsQuery,
  useMarkAdminNotificationsReadMutation,
} from '../../features/admin/adminApi.js';

export default function AdminNotificationsPanel() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const location = useLocation();
  const { data } = useGetAdminNotificationsQuery({ limit: 15 });
  const [markAllRead] = useMarkAdminNotificationsReadMutation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const notifications = data?.data?.notifications || [];
  const unreadCount = data?.data?.unreadCount || 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Admin notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-beige-200 bg-ivory-50 text-espresso-800 transition-colors hover:bg-beige-100"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pastel-terracotta px-1 text-[10px] font-semibold text-ivory-50">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-beige-200 bg-ivory-50 p-4 shadow-soft">
            <div className="flex items-center justify-between border-b border-beige-200 pb-2.5">
              <h3 className="font-serif text-base font-semibold text-espresso-900">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-leather-600 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="py-6 text-center text-xs text-espresso-700">
                No notifications yet.
              </div>
            ) : (
              <ul className="max-h-72 divide-y divide-beige-200 overflow-y-auto">
                {notifications.map((n) => (
                  <li
                    key={n._id}
                    className={`py-2.5 text-xs ${!n.isRead ? 'font-medium' : 'opacity-75'}`}
                  >
                    <p className="font-semibold text-espresso-900">{n.title}</p>
                    <p className="mt-0.5 text-espresso-700">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-2 border-t border-beige-200 pt-2 text-center">
              <Link
                to="/admin/notifications"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-leather-600 hover:underline"
              >
                View Notification Center &amp; Templates →
              </Link>
            </div>
          </div>
      )}
    </div>
  );
}
