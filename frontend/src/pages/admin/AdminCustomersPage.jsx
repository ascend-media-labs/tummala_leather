import ActionPage, {
  useActionPage,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Ban,
  CheckCircle,
  Download,
  Eye,
  FileSpreadsheet,
  MessageSquarePlus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  Input,
  Pagination,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useAddAdminCustomerNoteMutation,
  useGetAdminCustomerDetailQuery,
  useGetAdminCustomersQuery,
  useUpdateAdminCustomerStatusMutation,
} from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
}

function formatDate(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const SEGMENT_OPTIONS = [
  { value: '', label: 'All Segments' },
  { value: 'vip', label: 'VIP' },
  { value: 'repeat', label: 'Repeat Buyer' },
  { value: 'new', label: 'New Customer' },
  { value: 'at_risk', label: 'At Risk' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'blocked', label: 'Blocked' },
];

const EXPORT_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Mobile' },
  { key: 'segment', label: 'Segment' },
  { key: 'totalOrders', label: 'Total Orders' },
  {
    key: 'totalSpentInr',
    label: 'Total Purchase (INR)',
    getValue: (r) => ((r.totalSpentPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'aovInr',
    label: 'Avg Order Value (INR)',
    getValue: (r) => ((r.averageOrderValuePaise || 0) / 100).toFixed(2),
  },
  {
    key: 'lastOrderDate',
    label: 'Last Order Date',
    getValue: (r) => (r.lastOrderDate ? new Date(r.lastOrderDate).toISOString().slice(0, 10) : ''),
  },
  {
    key: 'status',
    label: 'Status',
    getValue: (r) => (r.isBlocked ? 'Blocked' : r.isActive === false ? 'Inactive' : 'Active'),
  },
  {
    key: 'createdAt',
    label: 'Registration Date',
    getValue: (r) => (r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : ''),
  },
];

function Customer360Page({ customerId, onClose }) {
  const [tab, setTab] = useState('orders');
  const [noteText, setNoteText] = useState('');
  const { data, isLoading } = useGetAdminCustomerDetailQuery(customerId, { skip: !customerId });
  const [updateStatus, { isLoading: updatingStatus }] = useUpdateAdminCustomerStatusMutation();
  const [addNote, { isLoading: addingNote }] = useAddAdminCustomerNoteMutation();

  const customer = data?.data?.customer;
  if (!isLoading && !customer) return <RecordUnavailable back={onClose} />;

  const metrics = data?.data?.metrics || {};
  const orders = data?.data?.orders || [];
  const addresses = data?.data?.addresses || [];
  const payments = data?.data?.payments || [];
  const returns = data?.data?.returns || [];
  const refunds = data?.data?.refunds || [];
  const couponHistory = data?.data?.couponHistory || [];
  const wishlist = data?.data?.wishlist || [];
  const reviews = data?.data?.reviews || [];
  const notes = [...(customer?.adminNotes || [])].reverse();

  const handleStatusChange = async (payload, msg) => {
    try {
      await updateStatus({ id: customer._id, ...payload }).unwrap();
      toast.success(msg);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update customer');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await addNote({ id: customer._id, note: noteText.trim() }).unwrap();
      setNoteText('');
      toast.success('Customer note added');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to add note');
    }
  };

  const tabs = [
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'addresses', label: `Addresses (${addresses.length})` },
    { id: 'payments', label: `Payments (${payments.length})` },
    { id: 'returns', label: `Returns & Refunds (${returns.length + refunds.length})` },
    { id: 'coupons', label: `Coupons (${couponHistory.length})` },
    { id: 'wishlist', label: `Wishlist (${wishlist.length})` },
    { id: 'reviews', label: `Reviews (${reviews.length})` },
    { id: 'notes', label: `Notes (${notes.length})` },
  ];

  return (
    <ActionPage
      onBack={onClose}
      title={customer?.name || 'Customer Profile'}
      description={
        customer
          ? `${customer.email} • ${customer.phone || 'No mobile'} • Registered ${formatDate(customer.createdAt)}`
          : ''
      }
    >
      {isLoading ? (
        <p className="text-sm text-espresso-700">Loading customer 360° profile...</p>
      ) : (
        <div className="space-y-6 text-xs">
          {/* Status, Segmentation & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige-200 bg-beige-50/60 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {customer.isBlocked ? (
                <Badge variant="danger">Blocked</Badge>
              ) : (
                <Badge variant={customer.isActive !== false ? 'sage' : 'tan'}>
                  {customer.isActive !== false ? 'Active' : 'Inactive'}
                </Badge>
              )}
              <Badge variant="tan">Segment: {String(customer.segment || 'new').toUpperCase()}</Badge>
              <Badge variant={customer.isEmailVerified ? 'sage' : 'default'}>
                {customer.isEmailVerified ? 'Email Verified' : 'Unverified'}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <SelectDropdown
                  value={customer.segment || 'new'}
                  onChange={(e) =>
                    handleStatusChange({ segment: e.target.value }, 'Customer segment updated')
                  }
                  options={SEGMENT_OPTIONS.filter((o) => o.value !== '')}
                />
              </div>
              {!customer.isBlocked && (
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={updatingStatus}
                  onClick={() =>
                    handleStatusChange(
                      { isActive: customer.isActive === false },
                      customer.isActive === false ? 'Customer activated' : 'Customer deactivated'
                    )
                  }
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  {customer.isActive === false ? 'Activate' : 'Deactivate'}
                </Button>
              )}
              <Button
                variant={customer.isBlocked ? 'primary' : 'danger'}
                size="sm"
                isLoading={updatingStatus}
                onClick={() =>
                  handleStatusChange(
                    { isBlocked: !customer.isBlocked },
                    customer.isBlocked ? 'Customer unblocked' : 'Customer blocked'
                  )
                }
              >
                <Ban className="h-3.5 w-3.5" />
                {customer.isBlocked ? 'Unblock Customer' : 'Block Customer'}
              </Button>
            </div>
          </div>

          {/* Purchase Metrics */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-beige-200 bg-white p-3.5">
              <p className="uppercase tracking-wider text-espresso-600">Total Orders</p>
              <p className="mt-1 text-lg font-semibold text-espresso-900">
                {metrics.totalOrders ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-beige-200 bg-white p-3.5">
              <p className="uppercase tracking-wider text-espresso-600">Total Purchase</p>
              <p className="mt-1 text-lg font-semibold text-espresso-900">
                {formatInr(metrics.totalSpentPaise ?? 0)}
              </p>
            </div>
            <div className="rounded-xl border border-beige-200 bg-white p-3.5">
              <p className="uppercase tracking-wider text-espresso-600">Avg Order Value</p>
              <p className="mt-1 text-lg font-semibold text-espresso-900">
                {formatInr(metrics.averageOrderValuePaise ?? 0)}
              </p>
            </div>
            <div className="rounded-xl border border-beige-200 bg-white p-3.5">
              <p className="uppercase tracking-wider text-espresso-600">Last Order Date</p>
              <p className="mt-1 text-sm font-semibold text-espresso-900">
                {formatDate(metrics.lastOrderDate)}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-beige-200">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`border-b-2 px-3 py-2 text-xs font-medium ${
                  tab === t.id
                    ? 'border-espresso-900 text-espresso-900'
                    : 'border-transparent text-espresso-600 hover:text-espresso-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {tab === 'orders' && (
            <div className="space-y-2">
              {orders.length === 0 ? (
                <p className="text-espresso-600">No orders placed yet.</p>
              ) : (
                orders.map((o) => (
                  <div
                    key={o._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-beige-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-espresso-900">{o.orderNumber}</p>
                      <p className="text-espresso-600">
                        {formatDate(o.createdAt)} • {(o.items || []).length} item(s) •{' '}
                        {o.paymentMethod?.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-espresso-900">
                        {formatInr(o.pricing?.grandTotalPaise)}
                      </span>
                      <Badge variant="tan">{String(o.status || '').replace(/_/g, ' ')}</Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.length === 0 ? (
                <p className="text-espresso-600">No saved addresses.</p>
              ) : (
                addresses.map((a) => (
                  <div key={a._id} className="rounded-xl border border-beige-200 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-espresso-900">{a.fullName}</p>
                      {a.isDefault && <Badge variant="sage">Default</Badge>}
                    </div>
                    <p className="mt-1 text-espresso-700">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ''}
                    </p>
                    <p className="text-espresso-700">
                      {a.city}, {a.state} — {a.pincode}
                    </p>
                    <p className="mt-1 text-espresso-600">Phone: {a.phone}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-2">
              {payments.length === 0 ? (
                <p className="text-espresso-600">No payment records.</p>
              ) : (
                payments.map((p) => (
                  <div
                    key={p._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-beige-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-espresso-900">
                        {p.order?.orderNumber || 'Order'} •{' '}
                        <span className="uppercase">{p.method}</span>
                      </p>
                      <p className="font-mono text-espresso-600">
                        {p.razorpayPaymentId || p.razorpayOrderId || 'COD'} • {formatDate(p.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatInr(p.amountPaise)}</span>
                      <Badge variant={p.status === 'captured' ? 'sage' : 'tan'}>{p.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'returns' && (
            <div className="space-y-4">
              <div>
                <p className="mb-2 font-semibold uppercase tracking-wider text-espresso-700">
                  Return Requests ({returns.length})
                </p>
                {returns.length === 0 ? (
                  <p className="text-espresso-600">No return requests.</p>
                ) : (
                  <div className="space-y-2">
                    {returns.map((r) => (
                      <div
                        key={r._id}
                        className="flex items-center justify-between rounded-xl border border-beige-200 p-3"
                      >
                        <div>
                          <p className="font-semibold text-espresso-900">
                            {r.order?.orderNumber || 'Order'} • {r.type}
                          </p>
                          <p className="text-espresso-600">{r.reason || '—'}</p>
                        </div>
                        <Badge variant="tan">{r.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="mb-2 font-semibold uppercase tracking-wider text-espresso-700">
                  Refunds ({refunds.length})
                </p>
                {refunds.length === 0 ? (
                  <p className="text-espresso-600">No refunds issued.</p>
                ) : (
                  <div className="space-y-2">
                    {refunds.map((rf) => (
                      <div
                        key={rf._id}
                        className="flex items-center justify-between rounded-xl border border-beige-200 p-3"
                      >
                        <div>
                          <p className="font-semibold text-espresso-900">
                            {rf.order?.orderNumber || 'Order'} • {formatInr(rf.amountPaise)}
                          </p>
                          <p className="text-espresso-600">{formatDate(rf.createdAt)}</p>
                        </div>
                        <Badge variant={rf.status === 'processed' ? 'sage' : 'tan'}>
                          {rf.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'coupons' && (
            <div className="space-y-2">
              {couponHistory.length === 0 ? (
                <p className="text-espresso-600">No coupons used yet.</p>
              ) : (
                couponHistory.map((c, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-beige-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-espresso-900">
                        {c.couponCode} • {c.orderNumber}
                      </p>
                      <p className="text-espresso-600">{formatDate(c.createdAt)}</p>
                    </div>
                    <span className="font-semibold text-emerald-700">
                      -{formatInr(c.discountPaise)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-2">
              {wishlist.length === 0 ? (
                <p className="text-espresso-600">Wishlist is empty.</p>
              ) : (
                wishlist.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-beige-200 p-3"
                  >
                    <div>
                      <p className="font-semibold text-espresso-900">
                        {w.product?.name || 'Product'}
                      </p>
                      <p className="font-mono text-espresso-600">{w.variantSku || '—'}</p>
                    </div>
                    <span className="font-semibold">
                      {formatInr(w.product?.variants?.[0]?.sellingPricePaise || 0)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-2">
              {reviews.length === 0 ? (
                <p className="text-espresso-600">No reviews submitted yet.</p>
              ) : (
                reviews.map((rv) => (
                  <div key={rv._id} className="rounded-xl border border-beige-200 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-espresso-900">
                        {rv.product?.name || 'Product'} • {rv.rating}/5 ★
                      </p>
                      <Badge variant="tan">{rv.status || 'published'}</Badge>
                    </div>
                    {rv.title && <p className="mt-1 font-medium text-espresso-800">{rv.title}</p>}
                    <p className="mt-0.5 text-espresso-700">{rv.comment}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'notes' && (
            <div className="space-y-3">
              <form onSubmit={handleAddNote} className="flex gap-2">
                <Input
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add internal note about this customer..."
                />
                <Button type="submit" variant="primary" size="sm" isLoading={addingNote}>
                  <MessageSquarePlus className="h-4 w-4" />
                  Add Note
                </Button>
              </form>
              {notes.length === 0 ? (
                <p className="text-espresso-600">No internal notes recorded.</p>
              ) : (
                <ul className="space-y-2">
                  {notes.map((n, idx) => (
                    <li key={idx} className="rounded-xl border border-beige-200 bg-beige-50/50 p-3">
                      <p className="text-espresso-900">{n.note}</p>
                      <p className="mt-1 text-[11px] text-espresso-600">
                        {n.addedByName || 'Admin'} • {formatDate(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </ActionPage>
  );
}

export default function AdminCustomersPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [segment, setSegment] = useState('');
  const [page, setPage] = useState(1);
  const { action, id, openPage, back } = useActionPage();
  const userRole = useSelector((state) => state.auth?.user?.role);
  const canExport = ['admin', 'superadmin'].includes(userRole);

  const { data, isLoading } = useGetAdminCustomersQuery({ q, status, segment, page });
  const [updateStatus] = useUpdateAdminCustomerStatusMutation();

  const customers = data?.data?.customers || [];
  const pagination = data?.data?.pagination || { page: 1, totalPages: 1 };

  const handleQuickBlock = async (row) => {
    try {
      await updateStatus({ id: row._id, isBlocked: !row.isBlocked }).unwrap();
      toast.success(row.isBlocked ? `${row.name} unblocked` : `${row.name} blocked`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update customer');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Customer',
      render: (r) => (
        <div>
          <p className="font-semibold text-espresso-900">{r.name}</p>
          <p className="text-xs text-espresso-600">{r.email}</p>
          <p className="text-xs text-espresso-600">{r.phone || '—'}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Registered',
      render: (r) => (
        <span className="text-xs text-espresso-700">
          {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}
        </span>
      ),
    },
    {
      key: 'segment',
      header: 'Segment',
      render: (r) => (
        <Badge variant={r.segment === 'vip' ? 'sage' : 'tan'}>
          {String(r.segment || 'new').toUpperCase()}
        </Badge>
      ),
    },
    {
      key: 'orders',
      header: 'Orders & Spend',
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-espresso-900">
            {r.totalOrders || 0} orders • {formatInr(r.totalSpentPaise || 0)}
          </p>
          <p className="text-espresso-600">
            AOV: {formatInr(r.averageOrderValuePaise || 0)}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) =>
        r.isBlocked ? (
          <Badge variant="danger">Blocked</Badge>
        ) : (
          <Badge variant={r.isActive !== false ? 'sage' : 'tan'}>
            {r.isActive !== false ? 'Active' : 'Inactive'}
          </Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openPage('view', r._id)}
            title="View Customer Details"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
          <button
            type="button"
            onClick={() => handleQuickBlock(r)}
            title={r.isBlocked ? 'Unblock Customer' : 'Block Customer'}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <ShieldAlert className={`h-4 w-4 ${r.isBlocked ? 'text-red-600' : ''}`} />
          </button>
        </div>
      ),
    },
  ];

  if (action === 'view' && id) return <Customer360Page customerId={id} onClose={back} />;

  return (
    <div className="space-y-5">
      <SeoHead title="Customers — Tummala Admin" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Customer Management</h1>
          <p className="mt-1 text-sm text-espresso-700">
            View customer profiles, purchase metrics, 360° history, segmentation, and status.
          </p>
        </div>
        {canExport && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportToCsv('tummala-customers.csv', customers, EXPORT_COLUMNS)}
              disabled={!customers.length}
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportToExcel('tummala-customers.xls', customers, EXPORT_COLUMNS)}
              disabled={!customers.length}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
        <div className="min-w-[220px] flex-1">
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, phone..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={segment}
            onChange={(e) => {
              setSegment(e.target.value);
              setPage(1);
            }}
            options={SEGMENT_OPTIONS}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        isLoading={isLoading}
        emptyTitle="No customers found"
      />
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
