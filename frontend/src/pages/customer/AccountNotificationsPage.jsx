import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import {
  useGetMyNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../../features/customer/orderApi.js';

export default function AccountNotificationsPage() {
  const copy = useStoreCopy('AccountNotifications');

  const { data, isLoading } = useGetMyNotificationsQuery();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

  const notifications = data?.data?.notifications || [];

  const handleMarkAll = async () => {
    await markAllRead().unwrap();
    toast.success('All notifications marked as read');
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Notifications — Tummala Group" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-espresso-900">{copy.notifications}</h2>
        {notifications.some((n) => !n.isRead) && (
          <Button variant="secondary" size="sm" isLoading={markingAll} onClick={handleMarkAll}>
            <CheckCheck className="h-4 w-4" />
            {copy.markAllRead}
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-espresso-700">{copy.loadingNotifications}</p>
      ) : notifications.length === 0 ? (
        <EmptyState
          title={copy.youReAllCaughtUp}
          description={copy.orderUpdatesShippingAlertsAndRefund}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n._id}
              className={`flex items-start justify-between gap-4 p-4 ${
                !n.isRead ? 'border-leather-400 bg-rose-100/30' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 text-leather-600" />
                <div>
                  <p className="text-sm font-semibold text-espresso-900">{n.title}</p>
                  <p className="mt-0.5 text-xs text-espresso-700">{n.message}</p>
                  <p className="mt-1 text-[11px] text-espresso-700/75">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              {!n.isRead ? (
                <Button variant="secondary" size="sm" onClick={() => markRead(n._id)}>
                  {copy.markRead}
                </Button>
              ) : (
                <Badge variant="default">{copy.read}</Badge>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
