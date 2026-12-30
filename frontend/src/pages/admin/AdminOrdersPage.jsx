import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Input, SelectDropdown } from '../../components/common/index.js';
import {
  useCreateOrderShipmentMutation,
  useGetAdminOrdersQuery,
  useUpdateAdminOrderStatusMutation,
} from '../../features/customer/orderApi.js';
import { useCreateAssistedSocialOrderMutation } from '../../features/admin/adminApi.js';

const ORDER_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending_payment', label: 'Pending Payment' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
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
export default function AdminOrdersPage() {
  const [params, setParams] = useSearchParams();
  const statusFilter = params.get('status') || '';
  const { action, id, openPage, back } = useActionPage();
  const [nextStatus, setNextStatus] = useState('');
  const [assistedForm, setAssistedForm] = useState(emptyOrder);

  const { data, isLoading } = useGetAdminOrdersQuery(statusFilter);
  const [updateOrderStatus, { isLoading: updating }] = useUpdateAdminOrderStatusMutation();
  const [createShipment, { isLoading: creatingShipment }] = useCreateOrderShipmentMutation();
  const [createAssisted, { isLoading: creatingAssisted }] = useCreateAssistedSocialOrderMutation();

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

  const orders = data?.data?.orders || [];

  const selectedOrder = orders.find((order) => String(order._id) === id);
  const handleCreateShipment = async () => {
    if (!selectedOrder) return;
    try {
      await createShipment(selectedOrder._id).unwrap();
      toast.success('Shipment created in Shiprocket (Sandbox)');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create shipment');
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !nextStatus) return;
    try {
      await updateOrderStatus({
        id: selectedOrder._id,
        status: nextStatus,
      }).unwrap();
      back();
      toast.success(`Order status updated to ${nextStatus}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update order');
    }
  };

  const columns = [
    {
      key: 'orderNumber',
      header: 'Order ID',
      render: (row) => <span className="font-semibold text-espresso-900">{row.orderNumber}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => row.user?.name || row.shippingAddress?.fullName || '—',
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (row) => <span className="capitalize">{row.channel}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      render: (row) => formatInr(row.pricing?.grandTotalPaise),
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
          onClick={() => {
            openPage('edit', row._id);
          }}
        >
          Manage
        </Button>
      ),
    },
  ];

  usePageDraft(action, id, selectedOrder, (order) => {
    if (order) setNextStatus(order.status);
    else setAssistedForm(emptyOrder);
  });
  if (action === 'edit' && !selectedOrder)
    return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'edit')
    return (
      <ActionPage
        onBack={back}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : 'Order'}
      >
        {selectedOrder && (
          <div className="space-y-6 text-sm">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-espresso-700">
                Shipping Address
              </p>
              <p className="mt-1 font-semibold text-espresso-900">
                {selectedOrder.shippingAddress?.fullName}
              </p>
              <p className="text-xs text-espresso-700">
                {selectedOrder.shippingAddress?.line1}, {selectedOrder.shippingAddress?.city},{' '}
                {selectedOrder.shippingAddress?.state} — {selectedOrder.shippingAddress?.pincode}
              </p>
              <p className="text-xs text-espresso-700">
                Phone: {selectedOrder.shippingAddress?.phone}
              </p>
            </div>

            <div className="border-t border-beige-200 pt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-espresso-700">
                Items
              </p>
              <ul className="mt-2 space-y-2 text-xs">
                {(selectedOrder.items || []).map((item) => (
                  <li key={item.variantSku} className="flex justify-between">
                    <span>
                      {item.productName} ({item.variantSku}) × {item.quantity}
                    </span>
                    <span className="font-semibold">{formatInr(item.lineTotalPaise)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 border-t border-beige-200 pt-4">
              <SelectDropdown
                label="Update Order Status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                options={ORDER_STATUS_OPTIONS.filter((o) => o.value !== '')}
              />
              <Button
                variant="primary"
                className="w-full"
                isLoading={updating}
                onClick={handleUpdateStatus}
              >
                Save Status
              </Button>
              {['confirmed', 'processing', 'packed'].includes(selectedOrder.status) && (
                <Button
                  variant="secondary"
                  className="w-full"
                  isLoading={creatingShipment}
                  onClick={handleCreateShipment}
                >
                  Create Shiprocket Shipment
                </Button>
              )}
            </div>
          </div>
        )}
      </ActionPage>
    );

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
    <div className="space-y-6">
      <SeoHead title="Orders — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Orders Management</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Track customer orders, verify payments, and update fulfillment stages.
          </p>
        </div>

        <div className="flex items-center gap-3">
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
          <Button variant="primary" size="sm" onClick={() => openPage('add')}>
            <Plus className="h-4 w-4" />
            Assisted Social Order
          </Button>
        </div>
      </div>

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
