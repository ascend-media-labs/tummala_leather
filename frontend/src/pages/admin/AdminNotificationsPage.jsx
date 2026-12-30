import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Mail,
  MessageCircle,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useGetAdminNotificationsQuery,
  useGetAdminSettingsQuery,
  useMarkAdminNotificationReadMutation,
  useMarkAdminNotificationsReadMutation,
  useUpdateAdminSettingsMutation,
} from '../../features/admin/adminApi.js';

function formatDate(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const EVENT_TYPE_OPTIONS = [
  { value: '', label: 'All Notification Types' },
  { value: 'ORDER_PLACED', label: 'New Orders' },
  { value: 'PAYMENT_SUCCESS', label: 'Payment Success' },
  { value: 'PAYMENT_FAILED', label: 'Payment Failed' },
  { value: 'LOW_STOCK_ALERT', label: 'Low Stock Alerts' },
  { value: 'ORDER_CANCELLED', label: 'Order Cancellations' },
  { value: 'RETURN_REQUESTED', label: 'Return Requests' },
  { value: 'REFUND_PROCESSED', label: 'Refunds' },
  { value: 'CUSTOMER_REGISTERED', label: 'Customer Registrations' },
];

const TEMPLATE_KEYS = [
  { key: 'newOrder', label: 'New Order Confirmation' },
  { key: 'paymentSuccess', label: 'Payment Success' },
  { key: 'paymentFailed', label: 'Payment Failure' },
  { key: 'cancellation', label: 'Order Cancellation' },
  { key: 'returnRefund', label: 'Return & Refund Update' },
  { key: 'welcomeCustomer', label: 'Customer Registration Welcome' },
];

const CHANNEL_EVENTS = [
  { key: 'newOrder', label: 'New Order' },
  { key: 'paymentSuccess', label: 'Payment Success' },
  { key: 'paymentFailed', label: 'Payment Failure' },
  { key: 'lowStock', label: 'Low Stock Alert' },
  { key: 'cancellation', label: 'Order Cancellation' },
  { key: 'returnRefund', label: 'Return & Refund' },
  { key: 'customerRegistration', label: 'Customer Registration' },
];

export default function AdminNotificationsPage() {
  const [tab, setTab] = useState('history');
  const [filters, setFilters] = useState({ q: '', type: '', status: '' });

  const { data, isLoading } = useGetAdminNotificationsQuery(filters);
  const { data: settingsData } = useGetAdminSettingsQuery();
  const [markOne] = useMarkAdminNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAdminNotificationsReadMutation();
  const [updateSettings, { isLoading: savingConfig }] = useUpdateAdminSettingsMutation();

  const [config, setConfig] = useState({
    channels: {
      newOrder: { email: true, sms: false, whatsapp: true },
      paymentSuccess: { email: true, sms: false, whatsapp: true },
      paymentFailed: { email: true, sms: true, whatsapp: false },
      lowStock: { email: true, sms: false, whatsapp: false },
      cancellation: { email: true, sms: false, whatsapp: true },
      returnRefund: { email: true, sms: false, whatsapp: true },
      customerRegistration: { email: true, sms: false, whatsapp: false },
    },
    sms: { enabled: false, provider: 'msg91', senderId: 'TUMMLA', templateId: '' },
    whatsapp: { enabled: false, provider: 'meta_cloud', businessPhoneNumber: '', phoneNumberId: '' },
    emailTemplates: {
      newOrder: { subject: 'Order Confirmed: {{orderNumber}}', body: '' },
      paymentSuccess: { subject: 'Payment Received for {{orderNumber}}', body: '' },
      paymentFailed: { subject: 'Payment Failed for {{orderNumber}}', body: '' },
      cancellation: { subject: 'Order {{orderNumber}} Cancelled', body: '' },
      returnRefund: { subject: 'Return & Refund Update — {{orderNumber}}', body: '' },
      welcomeCustomer: { subject: 'Welcome to Tummala Leather Atelier', body: '' },
    },
  });

  useEffect(() => {
    const nc = settingsData?.data?.settings?.notificationConfig;
    if (!nc) return;
    setConfig((prev) => ({
      channels: { ...prev.channels, ...(nc.channels || {}) },
      sms: { ...prev.sms, ...(nc.sms || {}) },
      whatsapp: { ...prev.whatsapp, ...(nc.whatsapp || {}) },
      emailTemplates: { ...prev.emailTemplates, ...(nc.emailTemplates || {}) },
    }));
  }, [settingsData]);

  const notifications = data?.data?.notifications || [];
  const unreadCount = data?.data?.unreadCount || 0;

  const handleToggleRead = async (row) => {
    try {
      await markOne({ id: row._id, isRead: !row.isRead }).unwrap();
    } catch {
      toast.error('Unable to update notification');
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      await updateSettings({ notificationConfig: config }).unwrap();
      toast.success('Notification templates & integrations saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save configuration');
    }
  };

  const columns = [
    {
      key: 'createdAt',
      header: 'Date',
      render: (n) => <span className="text-xs text-espresso-700">{formatDate(n.createdAt)}</span>,
    },
    {
      key: 'type',
      header: 'Event',
      render: (n) => (
        <Badge variant="tan">{String(n.type || 'system').replace(/_/g, ' ')}</Badge>
      ),
    },
    {
      key: 'content',
      header: 'Notification',
      render: (n) => (
        <div className="text-xs">
          <p className={`text-espresso-900 ${!n.isRead ? 'font-bold' : 'font-medium'}`}>
            {n.title}
          </p>
          <p className="text-espresso-700">{n.message}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (n) => (
        <Badge variant={n.isRead ? 'default' : 'sage'}>{n.isRead ? 'Read' : 'Unread'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (n) => (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => handleToggleRead(n)}>
            {n.isRead ? 'Mark Unread' : 'Mark Read'}
          </Button>
          {n.link && (
            <Link to={n.link} className="text-xs font-medium text-leather-600 hover:underline">
              Open
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SeoHead title="Notifications — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">
            Notifications Management
          </h1>
          <p className="mt-1 text-sm text-espresso-700">
            Track order, payment, stock, and customer alerts, and configure Email/SMS/WhatsApp templates.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            isLoading={markingAll}
            onClick={() => markAllRead()}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read ({unreadCount})
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-beige-200">
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'history'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <Bell className="h-4 w-4" />
          Notification History ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('templates')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'templates'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <Mail className="h-4 w-4" />
          Email Templates
        </button>
        <button
          type="button"
          onClick={() => setTab('channels')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'channels'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          SMS &amp; WhatsApp Integration
        </button>
      </div>

      {tab === 'history' && (
        <>
          <div className="grid gap-3 rounded-xl border border-beige-200 bg-white p-3 sm:grid-cols-3">
            <Input
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Search notifications..."
              leftIcon={<Search className="h-4 w-4" />}
            />
            <SelectDropdown
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              options={EVENT_TYPE_OPTIONS}
            />
            <SelectDropdown
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              options={[
                { value: '', label: 'All (Read & Unread)' },
                { value: 'unread', label: 'Unread Only' },
                { value: 'read', label: 'Read Only' },
              ]}
            />
          </div>

          <DataTable
            columns={columns}
            data={notifications}
            isLoading={isLoading}
            emptyTitle="No notifications found"
          />
        </>
      )}

      {tab === 'templates' && (
        <form onSubmit={handleSaveConfig} className="space-y-4">
          <p className="text-xs text-espresso-700">
            Supported placeholders: <code>{'{{customerName}}'}</code>,{' '}
            <code>{'{{orderNumber}}'}</code>, <code>{'{{amount}}'}</code>,{' '}
            <code>{'{{method}}'}</code>.
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            {TEMPLATE_KEYS.map((t) => {
              const tpl = config.emailTemplates[t.key] || { subject: '', body: '' };
              return (
                <div key={t.key} className="space-y-3 rounded-2xl border border-beige-200 bg-white p-4">
                  <h3 className="text-sm font-semibold text-espresso-900">{t.label}</h3>
                  <Input
                    label="Email Subject"
                    value={tpl.subject}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailTemplates: {
                          ...prev.emailTemplates,
                          [t.key]: { ...tpl, subject: e.target.value },
                        },
                      }))
                    }
                  />
                  <label className="block text-xs font-medium text-espresso-800">
                    Email Body
                    <textarea
                      rows={3}
                      className="mt-1 w-full rounded-xl border border-beige-300 bg-white p-2.5 text-sm font-normal text-espresso-900"
                      value={tpl.body}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          emailTemplates: {
                            ...prev.emailTemplates,
                            [t.key]: { ...tpl, body: e.target.value },
                          },
                        }))
                      }
                    />
                  </label>
                </div>
              );
            })}
          </div>
          <Button type="submit" variant="primary" isLoading={savingConfig}>
            Save Email Templates
          </Button>
        </form>
      )}

      {tab === 'channels' && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* SMS Integration */}
            <div className="space-y-3 rounded-2xl border border-beige-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-espresso-900">SMS Gateway Integration</h3>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(config.sms.enabled)}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, sms: { ...p.sms, enabled: e.target.checked } }))
                    }
                    className="h-4 w-4 rounded border-beige-300"
                  />
                  Enabled
                </label>
              </div>
              <SelectDropdown
                label="SMS Provider"
                value={config.sms.provider}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, sms: { ...p.sms, provider: e.target.value } }))
                }
                options={[
                  { value: 'msg91', label: 'MSG91 (DLT India)' },
                  { value: 'twilio', label: 'Twilio' },
                  { value: 'custom', label: 'Custom Webhook' },
                ]}
              />
              <Input
                label="Sender ID"
                value={config.sms.senderId}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, sms: { ...p.sms, senderId: e.target.value } }))
                }
              />
              <Input
                label="DLT / Flow Template ID"
                value={config.sms.templateId}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, sms: { ...p.sms, templateId: e.target.value } }))
                }
              />
            </div>

            {/* WhatsApp Integration */}
            <div className="space-y-3 rounded-2xl border border-beige-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-espresso-900">
                  WhatsApp Business Integration
                </h3>
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(config.whatsapp.enabled)}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        whatsapp: { ...p.whatsapp, enabled: e.target.checked },
                      }))
                    }
                    className="h-4 w-4 rounded border-beige-300"
                  />
                  Enabled
                </label>
              </div>
              <SelectDropdown
                label="WhatsApp Provider"
                value={config.whatsapp.provider}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    whatsapp: { ...p.whatsapp, provider: e.target.value },
                  }))
                }
                options={[
                  { value: 'meta_cloud', label: 'Meta WhatsApp Cloud API' },
                  { value: 'interakt', label: 'Interakt' },
                  { value: 'gupshup', label: 'Gupshup' },
                ]}
              />
              <Input
                label="Business WhatsApp Number"
                value={config.whatsapp.businessPhoneNumber}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    whatsapp: { ...p.whatsapp, businessPhoneNumber: e.target.value },
                  }))
                }
                placeholder="+919876543210"
              />
              <Input
                label="Phone Number ID"
                value={config.whatsapp.phoneNumberId}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    whatsapp: { ...p.whatsapp, phoneNumberId: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          {/* Per-Event Channel Matrix */}
          <div className="rounded-2xl border border-beige-200 bg-white p-5">
            <h3 className="mb-3 text-sm font-semibold text-espresso-900">
              Event Channel Routing
            </h3>
            <div className="divide-y divide-beige-100 text-xs">
              {CHANNEL_EVENTS.map((ev) => {
                const row = config.channels[ev.key] || { email: true, sms: false, whatsapp: false };
                return (
                  <div key={ev.key} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <span className="font-medium text-espresso-900">{ev.label}</span>
                    <div className="flex items-center gap-6">
                      {['email', 'sms', 'whatsapp'].map((ch) => (
                        <label key={ch} className="flex items-center gap-1.5 uppercase">
                          <input
                            type="checkbox"
                            checked={Boolean(row[ch])}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                channels: {
                                  ...prev.channels,
                                  [ev.key]: { ...row, [ch]: e.target.checked },
                                },
                              }))
                            }
                            className="h-4 w-4 rounded border-beige-300"
                          />
                          {ch}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Button type="submit" variant="primary" isLoading={savingConfig}>
            Save Channel Integrations
          </Button>
        </form>
      )}
    </div>
  );
}
