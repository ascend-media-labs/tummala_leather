import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { Link, useSearchParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Bell,
  Download,
  FileSpreadsheet,
  Filter,
  MessageSquarePlus,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Input, SelectDropdown } from '../../components/common/index.js';
import {
  useAddAdminOrderNoteMutation,
  useBulkUpdateAdminOrderStatusMutation,
  useCreateOrderShipmentMutation,
  useGetAdminOrdersQuery,
  useSendAdminOrderNotificationMutation,
  useUpdateAdminOrderStatusMutation,
  useUpdateAdminOrderTrackingMutation,
} from '../../features/customer/orderApi.js';
import { useCreateAssistedSocialOrderMutation } from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

const ORDER_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending_payment', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'return_requested', label: 'Return Requested' },
  { value: 'returned', label: 'Returned' },
  { value: 'refund_initiated', label: 'Refund Initiated' },
  { value: 'refunded', label: 'Refunded' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: '', label: 'All Payment Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'authorized', label: 'Authorized' },
  { value: 'captured', label: 'Captured / Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: '', label: 'All Payment Methods' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'netbanking', label: 'NetBanking' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'cod', label: 'Cash on Delivery' },
];

const SHIPPING_STATUS_OPTIONS = [
  { value: '', label: 'All Shipping Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'label_generated', label: 'Label Generated' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'rto', label: 'RTO' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
}

function formatDate(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const emptyOrder = {
  customerEmail: '',
  channel: 'instagram',
  channelHandle: '',
  variantSku: '',
  quantity: 1,
  fullName: '',
  phone: '',
  line1: '',
  city: '',
  state: '',
  pincode: '',
  paymentMethod: 'upi',
};

const emptyFilters = {
  q: '',
  paymentStatus: '',
  paymentMethod: '',
  shippingStatus: '',
  product: '',
  category: '',
  customer: '',
  minAmount: '',
  maxAmount: '',
  location: '',
  from: '',
  to: '',
};

const EXPORT_COLUMNS = [
  { key: 'orderNumber', label: 'Order ID' },
  {
    key: 'customer',
    label: 'Customer',
    getValue: (r) => r.user?.name || r.shippingAddress?.fullName || '',
  },
  {
    key: 'email',
    label: 'Email',
    getValue: (r) => r.user?.email || r.customerEmail || '',
  },
  {
    key: 'phone',
    label: 'Mobile',
    getValue: (r) => r.shippingAddress?.phone || r.user?.phone || '',
  },
  { key: 'channel', label: 'Channel' },
  { key: 'status', label: 'Order Status' },
  { key: 'paymentStatus', label: 'Payment Status' },
  { key: 'paymentMethod', label: 'Payment Method' },
  {
    key: 'subtotal',
    label: 'Subtotal (INR)',
    getValue: (r) => ((r.pricing?.subtotalPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'discount',
    label: 'Discount (INR)',
    getValue: (r) => ((r.pricing?.discountPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'tax',
    label: 'Tax (INR)',
    getValue: (r) => ((r.pricing?.taxPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'shipping',
    label: 'Shipping (INR)',
    getValue: (r) => ((r.pricing?.shippingPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'total',
    label: 'Total (INR)',
    getValue: (r) => ((r.pricing?.grandTotalPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'courier',
    label: 'Courier',
    getValue: (r) => r.shipment?.courierName || '',
  },
  {
    key: 'awb',
    label: 'Tracking ID',
    getValue: (r) => r.shipment?.awbCode || '',
  },
  {
    key: 'city',
    label: 'Delivery Location',
    getValue: (r) =>
      [r.shippingAddress?.city, r.shippingAddress?.state, r.shippingAddress?.pincode]
        .filter(Boolean)
        .join(', '),
  },
  {
    key: 'createdAt',
    label: 'Created At',
    getValue: (r) => (r.createdAt ? new Date(r.createdAt).toISOString() : ''),
  },
];

export default function AdminOrdersPage() {
  const [params, setParams] = useSearchParams();
  const statusFilter = params.get('status') || '';
  const { action, id, openPage, back } = useActionPage();
  const accessToken = useSelector((state) => state.auth?.accessToken);

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('confirmed');
  const [bulkNotify, setBulkNotify] = useState(true);

  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [notifyOnStatus, setNotifyOnStatus] = useState(true);
  const [trackingForm, setTrackingForm] = useState({
    courierName: '',
    awbCode: '',
    trackingUrl: '',
  });
  const [adminNoteText, setAdminNoteText] = useState('');
  const [notifyMessage, setNotifyMessage] = useState('');
  const [assistedForm, setAssistedForm] = useState(emptyOrder);

  const queryArgs = useMemo(
    () => ({
      status: statusFilter,
      ...filters,
    }),
    [statusFilter, filters]
  );

  const { data, isLoading } = useGetAdminOrdersQuery(queryArgs);
  const [updateOrderStatus, { isLoading: updating }] = useUpdateAdminOrderStatusMutation();
  const [updateTracking, { isLoading: updatingTracking }] = useUpdateAdminOrderTrackingMutation();
  const [addOrderNote, { isLoading: addingNote }] = useAddAdminOrderNoteMutation();
  const [sendNotification, { isLoading: sendingNotif }] = useSendAdminOrderNotificationMutation();
  const [bulkUpdateStatus, { isLoading: bulkUpdating }] = useBulkUpdateAdminOrderStatusMutation();
  const [createShipment, { isLoading: creatingShipment }] = useCreateOrderShipmentMutation();
  const [createAssisted, { isLoading: creatingAssisted }] = useCreateAssistedSocialOrderMutation();

  const orders = data?.data?.orders || [];
  const selectedOrder = orders.find((order) => String(order._id) === id);

  usePageDraft(action, id, selectedOrder, (order) => {
    if (order) {
      setNextStatus(order.status || '');
      setStatusNote('');
      setTrackingForm({
        courierName: order.shipment?.courierName || '',
        awbCode: order.shipment?.awbCode || '',
        trackingUrl: order.shipment?.trackingUrl || '',
      });
      setAdminNoteText('');
      setNotifyMessage('');
    } else {
      setAssistedForm(emptyOrder);
    }
  });

  const openOrderDocument = async (orderId, type, download = false) => {
    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';
      const headers = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      const res = await fetch(`${baseUrl}/admin/orders/${orderId}/${type}`, {
        credentials: 'include',
        headers,
      });
      if (!res.ok) throw new Error('Unable to generate document');
      const html = await res.text();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      if (download) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `${type}-${selectedOrder?.orderNumber || orderId}.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toast.error(err?.message || `Unable to open ${type}`);
    }
  };

  const handleAssistedSubmit = async (e) => {
    e.preventDefault();
    try {
      await createAssisted({
        customerEmail: assistedForm.customerEmail,
        channel: assistedForm.channel,
        channelHandle: assistedForm.channelHandle,
        items: [{ variantSku: assistedForm.variantSku, quantity: Number(assistedForm.quantity) }],
        shippingAddress: {
          fullName: assistedForm.fullName,
          phone: assistedForm.phone,
          line1: assistedForm.line1,
          city: assistedForm.city,
          state: assistedForm.state,
          pincode: assistedForm.pincode,
        },
        paymentMethod: assistedForm.paymentMethod,
      }).unwrap();
      toast.success(`Assisted ${assistedForm.channel} order created`);
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create assisted order');
    }
  };

  const handleCreateShipment = async () => {
    if (!selectedOrder) return;
    try {
      await createShipment(selectedOrder._id).unwrap();
      toast.success('Shipment created in Shiprocket (Sandbox)');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create shipment');
    }
  };

  const handleUpdateStatus = async (overrideStatus) => {
    const targetStatus = overrideStatus || nextStatus;
    if (!selectedOrder || !targetStatus) return;
    try {
      await updateOrderStatus({
        id: selectedOrder._id,
        status: targetStatus,
        note: statusNote || undefined,
        notifyCustomer: notifyOnStatus,
      }).unwrap();
      toast.success(`Order status updated to ${targetStatus.replace(/_/g, ' ')}`);
      setStatusNote('');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update order');
    }
  };

  const handleSaveTracking = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await updateTracking({
        id: selectedOrder._id,
        ...trackingForm,
      }).unwrap();
      toast.success('Courier and tracking details saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save tracking details');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !adminNoteText.trim()) return;
    try {
      await addOrderNote({
        id: selectedOrder._id,
        note: adminNoteText.trim(),
      }).unwrap();
      setAdminNoteText('');
      toast.success('Internal admin note added');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to add note');
    }
  };

  const handleSendNotification = async () => {
    if (!selectedOrder) return;
    try {
      await sendNotification({
        id: selectedOrder._id,
        status: selectedOrder.status,
        message: notifyMessage.trim() || undefined,
      }).unwrap();
      setNotifyMessage('');
      toast.success('Order status notification sent to customer');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to send notification');
    }
  };

  const handleBulkUpdate = async () => {
    if (!selectedIds.length || !bulkStatus) return;
    try {
      await bulkUpdateStatus({
        orderIds: selectedIds,
        status: bulkStatus,
        notifyCustomer: bulkNotify,
      }).unwrap();
      toast.success(`Updated ${selectedIds.length} orders to ${bulkStatus.replace(/_/g, ' ')}`);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err?.data?.message || 'Bulk update failed');
    }
  };

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(orders.map((o) => String(o._id)));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectOne = (orderId) => {
    const strId = String(orderId);
    setSelectedIds((prev) =>
      prev.includes(strId) ? prev.filter((x) => x !== strId) : [...prev, strId]
    );
  };

  const columns = [
    {
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label="Select all orders"
          checked={orders.length > 0 && selectedIds.length === orders.length}
          onChange={(e) => toggleSelectAll(e.target.checked)}
          className="h-4 w-4 rounded border-beige-300"
        />
      ),
      render: (row) => (
        <input
          type="checkbox"
          aria-label={`Select order ${row.orderNumber}`}
          checked={selectedIds.includes(String(row._id))}
          onChange={() => toggleSelectOne(row._id)}
          className="h-4 w-4 rounded border-beige-300"
        />
      ),
    },
    {
      key: 'orderNumber',
      header: 'Order ID',
      render: (row) => (
        <div>
          <p className="font-semibold text-espresso-900">{row.orderNumber}</p>
          <p className="text-xs text-espresso-600">{formatDate(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-espresso-900">
            {row.user?.name || row.shippingAddress?.fullName || '—'}
          </p>
          <p className="text-xs text-espresso-600">
            {row.shippingAddress?.phone || row.user?.email || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (row) => (
        <span className="text-xs text-espresso-800">
          {(row.items || []).reduce((sum, it) => sum + (it.quantity || 0), 0)} item(s)
        </span>
      ),
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-medium uppercase text-espresso-900">{row.paymentMethod}</p>
          <p className="capitalize text-espresso-600">{row.paymentStatus}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      render: (row) => (
        <span className="font-semibold text-espresso-900">
          {formatInr(row.pricing?.grandTotalPaise)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant="tan">{row.status.replace(/_/g, ' ')}</Badge>,
    },
    {
      key: 'actions',
      header: 'Manage',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => openPage('edit', row._id)}
        >
          Manage
        </Button>
      ),
    },
  ];

  if (action === 'edit' && !selectedOrder)
    return <RecordUnavailable loading={isLoading} back={back} />;

  if (action === 'edit' && selectedOrder) {
    const billing = selectedOrder.billingAddress || selectedOrder.shippingAddress || {};
    const shipping = selectedOrder.shippingAddress || {};
    const timeline = [...(selectedOrder.timeline || [])].reverse();
    const notes = [...(selectedOrder.adminNotes || [])].reverse();

    return (
      <ActionPage
        onBack={back}
        title={`Order ${selectedOrder.orderNumber}`}
        description={`Placed on ${formatDate(selectedOrder.createdAt)} • Channel: ${selectedOrder.channel}`}
      >
        <div className="space-y-6 text-sm">
          {/* Quick Document & Action Bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-beige-200 bg-beige-50/70 p-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openOrderDocument(selectedOrder._id, 'invoice', true)}
            >
              <Download className="h-4 w-4" />
              Download Invoice
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openOrderDocument(selectedOrder._id, 'label', false)}
            >
              <Printer className="h-4 w-4" />
              Print Shipping Label
            </Button>
            <Link to="/admin/returns">
              <Button variant="secondary" size="sm">
                <RotateCcw className="h-4 w-4" />
                Returns / Exchanges
              </Button>
            </Link>
            <Link to="/admin/refunds">
              <Button variant="secondary" size="sm">
                <RefreshCw className="h-4 w-4" />
                Initiate Refund
              </Button>
            </Link>
            {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'delivered' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleUpdateStatus('cancelled')}
                isLoading={updating}
              >
                <XCircle className="h-4 w-4 text-red-600" />
                Cancel Order
              </Button>
            )}
          </div>

          {/* Ordered Products */}
          <div className="rounded-lg border border-beige-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Ordered Products ({(selectedOrder.items || []).length})
            </p>
            <div className="mt-3 divide-y divide-beige-100">
              {(selectedOrder.items || []).map((item, idx) => (
                <div
                  key={`${item.variantSku}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-espresso-900">{item.productName}</p>
                    <p className="text-espresso-600">
                      SKU: {item.variantSku}
                      {item.size ? ` • Size: ${item.size}` : ''}
                      {item.color ? ` • Color: ${item.color}` : ''}
                      {` • Qty: ${item.quantity}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-espresso-900">
                      {formatInr(item.lineTotalPaise)}
                    </p>
                    <p className="text-espresso-600">
                      {formatInr(item.unitPricePaise)} each
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing & Payment Details */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Pricing Breakdown
              </p>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Subtotal</dt>
                  <dd className="font-medium">{formatInr(selectedOrder.pricing?.subtotalPaise)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-espresso-600">
                    Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}
                  </dt>
                  <dd className="font-medium text-emerald-700">
                    -{formatInr(selectedOrder.pricing?.discountPaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Taxes (GST)</dt>
                  <dd className="font-medium">{formatInr(selectedOrder.pricing?.taxPaise)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Shipping Charges</dt>
                  <dd className="font-medium">{formatInr(selectedOrder.pricing?.shippingPaise)}</dd>
                </div>
                <div className="flex justify-between border-t border-beige-200 pt-2 text-sm font-semibold text-espresso-900">
                  <dt>Grand Total</dt>
                  <dd>{formatInr(selectedOrder.pricing?.grandTotalPaise)}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Payment Details
              </p>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Method</dt>
                  <dd className="font-semibold uppercase">{selectedOrder.paymentMethod}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Status</dt>
                  <dd>
                    <Badge variant="tan">{selectedOrder.paymentStatus}</Badge>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Gateway</dt>
                  <dd className="capitalize">{selectedOrder.payment?.gateway || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-espresso-600">Transaction / Payment ID</dt>
                  <dd className="font-mono text-[11px]">
                    {selectedOrder.payment?.gatewayPaymentId ||
                      selectedOrder.payment?.gatewayOrderId ||
                      '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Shipping & Billing Addresses */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Shipping Address
              </p>
              <p className="mt-2 font-semibold text-espresso-900">{shipping.fullName || '—'}</p>
              <p className="text-xs text-espresso-700">
                {shipping.line1}
                {shipping.line2 ? `, ${shipping.line2}` : ''}
              </p>
              <p className="text-xs text-espresso-700">
                {shipping.city}, {shipping.state} — {shipping.pincode}
              </p>
              <p className="mt-1 text-xs text-espresso-700">Phone: {shipping.phone || '—'}</p>
            </div>

            <div className="rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Billing Address
              </p>
              <p className="mt-2 font-semibold text-espresso-900">{billing.fullName || '—'}</p>
              <p className="text-xs text-espresso-700">
                {billing.line1}
                {billing.line2 ? `, ${billing.line2}` : ''}
              </p>
              <p className="text-xs text-espresso-700">
                {billing.city}, {billing.state} — {billing.pincode}
              </p>
              <p className="mt-1 text-xs text-espresso-700">
                Email: {selectedOrder.user?.email || selectedOrder.customerEmail || '—'}
              </p>
            </div>
          </div>

          {/* Update Order Status & Notify Customer */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Update Order Status
              </p>
              <SelectDropdown
                label="Order Status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                options={ORDER_STATUS_OPTIONS.filter((o) => o.value !== '')}
              />
              <Input
                label="Status Note (Optional)"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="e.g. Dispatched from Hyderabad hub"
              />
              <label className="flex items-center gap-2 text-xs text-espresso-800">
                <input
                  type="checkbox"
                  checked={notifyOnStatus}
                  onChange={(e) => setNotifyOnStatus(e.target.checked)}
                  className="h-4 w-4 rounded border-beige-300"
                />
                Send status notification to customer
              </label>
              <Button
                variant="primary"
                className="w-full"
                isLoading={updating}
                onClick={() => handleUpdateStatus()}
              >
                Save Status
              </Button>
            </div>

            {/* Courier Partner & Tracking ID */}
            <form onSubmit={handleSaveTracking} className="space-y-3 rounded-lg border border-beige-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                  Courier & Tracking
                </p>
                {selectedOrder.shipment?.status && (
                  <Badge variant="tan">{selectedOrder.shipment.status.replace(/_/g, ' ')}</Badge>
                )}
              </div>
              <Input
                label="Courier Partner"
                value={trackingForm.courierName}
                onChange={(e) =>
                  setTrackingForm({ ...trackingForm, courierName: e.target.value })
                }
                placeholder="e.g. BlueDart / Delhivery / DTDC"
              />
              <Input
                label="Tracking ID / AWB"
                value={trackingForm.awbCode}
                onChange={(e) => setTrackingForm({ ...trackingForm, awbCode: e.target.value })}
                placeholder="e.g. AWB123456789"
              />
              <Input
                label="Tracking URL (Optional)"
                value={trackingForm.trackingUrl}
                onChange={(e) =>
                  setTrackingForm({ ...trackingForm, trackingUrl: e.target.value })
                }
                placeholder="https://..."
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="primary" className="flex-1" isLoading={updatingTracking}>
                  <Truck className="h-4 w-4" />
                  Save Tracking
                </Button>
                {['confirmed', 'processing', 'packed'].includes(selectedOrder.status) && (
                  <Button
                    type="button"
                    variant="secondary"
                    isLoading={creatingShipment}
                    onClick={handleCreateShipment}
                  >
                    Shiprocket
                  </Button>
                )}
              </div>
            </form>
          </div>

          {/* Send Direct Notification + Internal Admin Notes */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Customer Notification
              </p>
              <Input
                label="Custom Notification Message (Optional)"
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
                placeholder="Leave blank for automatic status update message"
              />
              <Button
                variant="secondary"
                className="w-full"
                isLoading={sendingNotif}
                onClick={handleSendNotification}
              >
                <Bell className="h-4 w-4" />
                Send Order Notification
              </Button>
            </div>

            <form onSubmit={handleAddNote} className="space-y-3 rounded-lg border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Internal Admin Notes
              </p>
              <div className="flex gap-2">
                <Input
                  value={adminNoteText}
                  onChange={(e) => setAdminNoteText(e.target.value)}
                  placeholder="Add internal note (not visible to customer)..."
                />
                <Button type="submit" variant="primary" size="sm" isLoading={addingNote}>
                  <MessageSquarePlus className="h-4 w-4" />
                  Add
                </Button>
              </div>
              {notes.length > 0 && (
                <ul className="max-h-36 space-y-2 overflow-y-auto pt-1 text-xs">
                  {notes.map((n, i) => (
                    <li key={i} className="rounded bg-beige-50 p-2">
                      <p className="text-espresso-900">{n.note}</p>
                      <p className="mt-0.5 text-[11px] text-espresso-600">
                        {formatDate(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </form>
          </div>

          {/* Complete Order Activity Timeline */}
          <div className="rounded-lg border border-beige-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Order Activity Timeline
            </p>
            {timeline.length === 0 ? (
              <p className="mt-2 text-xs text-espresso-600">No activity recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3 border-l-2 border-beige-300 pl-4 text-xs">
                {timeline.map((ev, i) => (
                  <li key={i} className="relative">
                    <span className="font-semibold capitalize text-espresso-900">
                      {String(ev.status || '').replace(/_/g, ' ')}
                    </span>
                    <span className="ml-2 text-espresso-600">{formatDate(ev.createdAt)}</span>
                    {ev.note && <p className="mt-0.5 text-espresso-700">{ev.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </ActionPage>
    );
  }

  if (action === 'add')
    return (
      <ActionPage
        onBack={back}
        title="Create Assisted Social Order (Instagram / WhatsApp)"
        description="Enforces live catalog pricing, stock reservation, and payment verification."
      >
        <form onSubmit={handleAssistedSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectDropdown
              label="Sales Channel"
              value={assistedForm.channel}
              onChange={(e) => setAssistedForm({ ...assistedForm, channel: e.target.value })}
              options={[
                { value: 'instagram', label: 'Instagram' },
                { value: 'whatsapp', label: 'WhatsApp' },
              ]}
            />
            <Input
              label="Customer Email"
              type="email"
              value={assistedForm.customerEmail}
              onChange={(e) => setAssistedForm({ ...assistedForm, customerEmail: e.target.value })}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Variant SKU"
              value={assistedForm.variantSku}
              onChange={(e) => setAssistedForm({ ...assistedForm, variantSku: e.target.value })}
              required
            />
            <Input
              label="Quantity"
              type="number"
              min={1}
              value={assistedForm.quantity}
              onChange={(e) => setAssistedForm({ ...assistedForm, quantity: e.target.value })}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Recipient Name"
              value={assistedForm.fullName}
              onChange={(e) => setAssistedForm({ ...assistedForm, fullName: e.target.value })}
              required
            />
            <Input
              label="Mobile (10 digits)"
              value={assistedForm.phone}
              onChange={(e) => setAssistedForm({ ...assistedForm, phone: e.target.value })}
              required
            />
          </div>
          <Input
            label="Address Line 1"
            value={assistedForm.line1}
            onChange={(e) => setAssistedForm({ ...assistedForm, line1: e.target.value })}
            required
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="City"
              value={assistedForm.city}
              onChange={(e) => setAssistedForm({ ...assistedForm, city: e.target.value })}
              required
            />
            <Input
              label="State"
              value={assistedForm.state}
              onChange={(e) => setAssistedForm({ ...assistedForm, state: e.target.value })}
              required
            />
            <Input
              label="Pincode"
              value={assistedForm.pincode}
              onChange={(e) => setAssistedForm({ ...assistedForm, pincode: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => back()}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creatingAssisted}>
              Create Order
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-4">
      <SeoHead title="Orders — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Orders Management</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Track customer orders, manage shipments, print labels, and process updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToCsv('tummala-orders.csv', orders, EXPORT_COLUMNS)}
            disabled={!orders.length}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToExcel('tummala-orders.xls', orders, EXPORT_COLUMNS)}
            disabled={!orders.length}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button variant="primary" size="sm" onClick={() => openPage('add')}>
            <Plus className="h-4 w-4" />
            Assisted Social Order
          </Button>
        </div>
      </div>

      {/* Search & Primary Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-500" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Search Order ID, customer name, email, or mobile..."
            className="w-full rounded-lg border border-beige-200 py-2 pl-9 pr-3 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
          />
        </div>
        <div className="w-48">
          <SelectDropdown
            value={statusFilter}
            onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
            options={[
              ORDER_STATUS_OPTIONS[0],
              { value: 'pending', label: 'Pending Orders' },
              ...ORDER_STATUS_OPTIONS.slice(1),
            ]}
          />
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowFilters((prev) => !prev)}
        >
          <Filter className="h-4 w-4" />
          {showFilters ? 'Hide Filters' : 'More Filters'}
        </Button>
      </div>

      {/* All 10 Order Filters Panel */}
      {showFilters && (
        <div className="grid gap-3 rounded-xl border border-beige-200 bg-beige-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectDropdown
            label="Payment Status"
            value={filters.paymentStatus}
            onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value })}
            options={PAYMENT_STATUS_OPTIONS}
          />
          <SelectDropdown
            label="Payment Method"
            value={filters.paymentMethod}
            onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })}
            options={PAYMENT_METHOD_OPTIONS}
          />
          <SelectDropdown
            label="Shipping Status"
            value={filters.shippingStatus}
            onChange={(e) => setFilters({ ...filters, shippingStatus: e.target.value })}
            options={SHIPPING_STATUS_OPTIONS}
          />
          <Input
            label="Customer"
            value={filters.customer}
            onChange={(e) => setFilters({ ...filters, customer: e.target.value })}
            placeholder="Name, email, or phone"
          />
          <Input
            label="Product / SKU"
            value={filters.product}
            onChange={(e) => setFilters({ ...filters, product: e.target.value })}
            placeholder="Product name or SKU"
          />
          <Input
            label="Category"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            placeholder="Category name or slug"
          />
          <Input
            label="Delivery Location"
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            placeholder="City, state, or pincode"
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Min ₹"
              type="number"
              value={filters.minAmount}
              onChange={(e) => setFilters({ ...filters, minAmount: e.target.value })}
              placeholder="0"
            />
            <Input
              label="Max ₹"
              type="number"
              value={filters.maxAmount}
              onChange={(e) => setFilters({ ...filters, maxAmount: e.target.value })}
              placeholder="50000"
            />
          </div>
          <Input
            label="From Date"
            type="date"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
          <Input
            label="To Date"
            type="date"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
          <div className="flex items-end sm:col-span-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFilters(emptyFilters);
                setParams({});
              }}
            >
              Reset All Filters
            </Button>
          </div>
        </div>
      )}

      {/* Bulk Status Update Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-espresso-300 bg-beige-100 p-3 text-sm">
          <span className="font-semibold text-espresso-900">
            {selectedIds.length} order(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-48">
              <SelectDropdown
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                options={ORDER_STATUS_OPTIONS.filter((o) => o.value !== '')}
              />
            </div>
            <label className="flex items-center gap-1.5 text-xs text-espresso-800">
              <input
                type="checkbox"
                checked={bulkNotify}
                onChange={(e) => setBulkNotify(e.target.checked)}
                className="h-4 w-4 rounded border-beige-300"
              />
              Notify customers
            </label>
            <Button
              variant="primary"
              size="sm"
              isLoading={bulkUpdating}
              onClick={handleBulkUpdate}
            >
              Apply Bulk Update
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        emptyTitle="No orders found"
        emptyDescription="Customer orders from Website, Instagram, and WhatsApp will appear here."
      />
    </div>
  );
}
