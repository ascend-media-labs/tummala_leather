import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useMemo, useState } from 'react';
import {
  Archive,
  History,
  Pencil,
  Plus,
  Power,
  Tag,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useCreateCouponMutation,
  useDeleteCouponMutation,
  useGetAdminCouponsQuery,
  useToggleCouponStatusMutation,
  useUpdateCouponMutation,
} from '../../features/customer/catalogApi.js';
import {
  useGetAdminCategoriesQuery,
  useGetAdminProductsQuery,
} from '../../features/admin/adminApi.js';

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

function getCouponLifecycleStatus(row) {
  if (row.isArchived) return { key: 'archived', label: 'Archived', variant: 'danger' };
  const now = new Date();
  if (row.validUntil && new Date(row.validUntil) < now) {
    return { key: 'expired', label: 'Expired', variant: 'danger' };
  }
  if (!row.isActive) return { key: 'inactive', label: 'Inactive', variant: 'tan' };
  if (row.validFrom && new Date(row.validFrom) > now) {
    return { key: 'scheduled', label: 'Scheduled', variant: 'tan' };
  }
  return { key: 'active', label: 'Active', variant: 'sage' };
}

const emptyForm = () => ({
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  buyQuantity: 2,
  getQuantity: 1,
  maxDiscountInr: '',
  minOrderInr: 0,
  usageLimit: '',
  perUserLimit: 1,
  validFrom: new Date().toISOString().slice(0, 10),
  validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  firstOrderOnly: false,
  isAutomatic: false,
  isActive: true,
  isArchived: false,
  applicableCategories: [],
  applicableProducts: [],
  applicableEmailsText: '',
});

export default function AdminCouponsPage() {
  const { action, id, openPage, back } = useActionPage();
  const [tab, setTab] = useState('coupons');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const { data, isLoading } = useGetAdminCouponsQuery();
  const { data: catData } = useGetAdminCategoriesQuery();
  const { data: prodData } = useGetAdminProductsQuery({ page: 1, limit: 200 });

  const [createCoupon, { isLoading: creating }] = useCreateCouponMutation();
  const [updateCoupon, { isLoading: updating }] = useUpdateCouponMutation();
  const [toggleStatus] = useToggleCouponStatusMutation();
  const [deleteCoupon, { isLoading: deleting }] = useDeleteCouponMutation();

  const coupons = data?.data?.coupons || [];
  const usageHistory = data?.data?.usageHistory || [];
  const summary = data?.data?.summary || {};
  const categories = catData?.data?.categories || [];
  const products = prodData?.data?.products || [];

  const filteredCoupons = useMemo(() => {
    if (!statusFilter) return coupons.filter((c) => !c.isArchived);
    return coupons.filter((c) => getCouponLifecycleStatus(c).key === statusFilter);
  }, [coupons, statusFilter]);

  const editingCoupon =
    action === 'edit' ? coupons.find((item) => String(item._id) === id) : null;

  const initializeCreate = () => setForm(emptyForm());

  const initializeEdit = (row) => {
    setForm({
      code: row.code || '',
      description: row.description || '',
      discountType: row.discountType || 'percentage',
      discountValue:
        row.discountType === 'flat'
          ? Math.round((row.discountValue || 0) / 100)
          : row.discountValue ?? 0,
      buyQuantity: row.buyQuantity || 2,
      getQuantity: row.getQuantity || 1,
      maxDiscountInr:
        row.maxDiscountPaise !== null && row.maxDiscountPaise !== undefined
          ? String(Math.round(row.maxDiscountPaise / 100))
          : '',
      minOrderInr: Math.round((row.minOrderPaise || 0) / 100),
      usageLimit: row.usageLimit ? String(row.usageLimit) : '',
      perUserLimit: row.perUserLimit ?? 1,
      validFrom: row.validFrom ? new Date(row.validFrom).toISOString().slice(0, 10) : '',
      validUntil: row.validUntil ? new Date(row.validUntil).toISOString().slice(0, 10) : '',
      firstOrderOnly: Boolean(row.firstOrderOnly),
      isAutomatic: Boolean(row.isAutomatic),
      isActive: row.isActive !== false,
      isArchived: Boolean(row.isArchived),
      applicableCategories: (row.applicableCategories || []).map((x) => String(x)),
      applicableProducts: (row.applicableProducts || []).map((x) => String(x)),
      applicableEmailsText: (row.applicableEmails || []).join(', '),
    });
  };

  const onSave = async (e) => {
    e.preventDefault();
    try {
      const discountValue =
        form.discountType === 'flat'
          ? Math.round(Number(form.discountValue || 0) * 100)
          : form.discountType === 'percentage'
          ? Math.round(Number(form.discountValue || 0))
          : 0;

      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue,
        buyQuantity: Number(form.buyQuantity) || 2,
        getQuantity: Number(form.getQuantity) || 1,
        maxDiscountPaise:
          form.maxDiscountInr !== '' ? Math.round(Number(form.maxDiscountInr) * 100) : null,
        minOrderPaise: Math.round(Number(form.minOrderInr || 0) * 100),
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        perUserLimit: Number(form.perUserLimit) || 1,
        validFrom: form.validFrom,
        validUntil: form.validUntil,
        firstOrderOnly: Boolean(form.firstOrderOnly),
        isAutomatic: Boolean(form.isAutomatic),
        isActive: Boolean(form.isActive),
        isArchived: Boolean(form.isArchived),
        applicableCategories: form.applicableCategories,
        applicableProducts: form.applicableProducts,
        applicableEmails: form.applicableEmailsText
          .split(',')
          .map((em) => em.trim().toLowerCase())
          .filter(Boolean),
      };

      if (editingCoupon) {
        await updateCoupon({ id: editingCoupon._id, ...payload }).unwrap();
        toast.success('Coupon updated');
      } else {
        await createCoupon(payload).unwrap();
        toast.success('Coupon created');
      }
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save coupon');
    }
  };

  const handleToggle = async (row) => {
    try {
      await toggleStatus(row._id).unwrap();
      toast.success(`${row.code} ${row.isActive ? 'deactivated' : 'activated'}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to toggle coupon');
    }
  };

  const handleArchiveToggle = async (row) => {
    const nextArchived = !row.isArchived;
    try {
      await updateCoupon({
        id: row._id,
        isArchived: nextArchived,
        ...(nextArchived ? { isActive: false } : {}),
      }).unwrap();
      toast.success(nextArchived ? `${row.code} archived` : `${row.code} restored`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update archive status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCoupon(deleteTarget._id).unwrap();
      toast.success('Coupon deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to delete coupon');
    }
  };

  const toggleSelection = (field, itemId) => {
    const strId = String(itemId);
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(strId)
        ? prev[field].filter((x) => x !== strId)
        : [...prev[field], strId],
    }));
  };

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (row) => (
        <div>
          <p className="font-semibold text-espresso-900">{row.code}</p>
          <div className="mt-0.5 flex flex-wrap gap-1">
            {row.isAutomatic && (
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                AUTO
              </span>
            )}
            {row.firstOrderOnly && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                1ST ORDER
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Offer',
      render: (row) => {
        if (row.discountType === 'free_shipping') return 'Free Shipping';
        if (row.discountType === 'bxgy') {
          return `Buy ${row.buyQuantity || 2} Get ${row.getQuantity || 1}`;
        }
        if (row.discountType === 'flat') return `${formatInr(row.discountValue)} off`;
        return `${row.discountValue}% off${
          row.maxDiscountPaise ? ` (max ${formatInr(row.maxDiscountPaise)})` : ''
        }`;
      },
    },
    {
      key: 'usage',
      header: 'Usage',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-espresso-900">
            {row.usedCount || 0} / {row.usageLimit ?? '∞'}
          </p>
          <p className="text-espresso-600">{row.perUserLimit ?? 1} / customer</p>
        </div>
      ),
    },
    {
      key: 'performance',
      header: 'Revenue / Discount',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-espresso-900">
            {formatInr(row.generatedRevenuePaise || 0)}
          </p>
          <p className="text-espresso-600">
            Disc: {formatInr(row.totalDiscountPaise || 0)} ({row.ordersCount || 0} orders)
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const st = getCouponLifecycleStatus(row);
        return <Badge variant={st.variant}>{st.label}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => openPage('edit', row._id)}
            title="Edit"
            aria-label={`Edit ${row.code}`}
            className="rounded-lg p-1.5 text-espresso-800 hover:bg-beige-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleToggle(row)}
            title={row.isActive ? 'Deactivate' : 'Activate'}
            aria-label={`Toggle ${row.code}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Power className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleArchiveToggle(row)}
            title={row.isArchived ? 'Restore' : 'Archive'}
            aria-label={`Archive ${row.code}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Archive className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete"
            aria-label={`Delete ${row.code}`}
            className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const historyColumns = [
    {
      key: 'createdAt',
      header: 'Date',
      render: (h) => <span className="text-xs text-espresso-700">{formatDate(h.createdAt)}</span>,
    },
    {
      key: 'orderNumber',
      header: 'Order ID',
      render: (h) => <span className="font-semibold text-espresso-900">{h.orderNumber}</span>,
    },
    {
      key: 'couponCode',
      header: 'Coupon',
      render: (h) => <Badge variant="tan">{h.couponCode}</Badge>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (h) => (
        <div className="text-xs">
          <p className="font-medium text-espresso-900">{h.customerName}</p>
          <p className="text-espresso-600">{h.customerEmail || '—'}</p>
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount Utilized',
      render: (h) => (
        <span className="font-semibold text-emerald-700">-{formatInr(h.discountPaise)}</span>
      ),
    },
    {
      key: 'total',
      header: 'Order Revenue',
      render: (h) => <span className="font-semibold">{formatInr(h.grandTotalPaise)}</span>,
    },
  ];

  usePageDraft(action, id, editingCoupon, (record) =>
    record ? initializeEdit(record) : initializeCreate()
  );

  if (action === 'edit' && !editingCoupon)
    return <RecordUnavailable loading={isLoading} back={back} />;

  if (action === 'add' || action === 'edit')
    return (
      <ActionPage
        onBack={back}
        title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create Promo Coupon'}
        description="Configure discount rules, validity dates, usage limits, and product/category/customer targeting."
      >
        <form onSubmit={onSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Coupon Code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="WELCOME10"
              disabled={Boolean(editingCoupon)}
              required
            />
            <Input
              label="Description (Optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. 15% off first leather bag order"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <SelectDropdown
              label="Discount Type"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              options={[
                { value: 'percentage', label: 'Percentage (%)' },
                { value: 'flat', label: 'Fixed Amount (₹)' },
                { value: 'free_shipping', label: 'Free Shipping' },
                { value: 'bxgy', label: 'Buy X Get Y (BXGY)' },
              ]}
            />
            {(form.discountType === 'percentage' || form.discountType === 'flat') && (
              <Input
                label={form.discountType === 'percentage' ? 'Discount (%)' : 'Discount Amount (₹)'}
                type="number"
                min={1}
                max={form.discountType === 'percentage' ? 100 : undefined}
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                required
              />
            )}
            {form.discountType === 'bxgy' && (
              <>
                <Input
                  label="Buy Quantity (X)"
                  type="number"
                  min={1}
                  value={form.buyQuantity}
                  onChange={(e) => setForm({ ...form, buyQuantity: e.target.value })}
                />
                <Input
                  label="Get Free Quantity (Y)"
                  type="number"
                  min={1}
                  value={form.getQuantity}
                  onChange={(e) => setForm({ ...form, getQuantity: e.target.value })}
                />
              </>
            )}
            {(form.discountType === 'percentage' || form.discountType === 'bxgy') && (
              <Input
                label="Max Discount Cap (₹, Optional)"
                type="number"
                min={0}
                value={form.maxDiscountInr}
                onChange={(e) => setForm({ ...form, maxDiscountInr: e.target.value })}
                placeholder="No cap"
              />
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Min Order Value (₹)"
              type="number"
              min={0}
              value={form.minOrderInr}
              onChange={(e) => setForm({ ...form, minOrderInr: e.target.value })}
            />
            <Input
              label="Total Usage Limit"
              type="number"
              min={1}
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              placeholder="Unlimited"
            />
            <Input
              label="Per-Customer Limit"
              type="number"
              min={1}
              value={form.perUserLimit}
              onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2 sm:col-span-1">
              <Input
                label="Start Date"
                type="date"
                value={form.validFrom}
                onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                required
              />
              <Input
                label="Expiry Date"
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                required
              />
            </div>
          </div>

          {/* Rules & Status Toggles */}
          <div className="flex flex-wrap gap-5 rounded-xl border border-beige-200 p-4 text-sm text-espresso-900">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-beige-300"
              />
              Active
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.firstOrderOnly}
                onChange={(e) => setForm({ ...form, firstOrderOnly: e.target.checked })}
                className="h-4 w-4 rounded border-beige-300"
              />
              First-Order Only
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isAutomatic}
                onChange={(e) => setForm({ ...form, isAutomatic: e.target.checked })}
                className="h-4 w-4 rounded border-beige-300"
              />
              Automatic Discount (auto-applied in cart)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isArchived}
                onChange={(e) => setForm({ ...form, isArchived: e.target.checked })}
                className="h-4 w-4 rounded border-beige-300"
              />
              Archived
            </label>
          </div>

          {/* Targeting: Categories, Products, Customers */}
          <div className="space-y-4 rounded-xl border border-beige-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Targeting & Eligibility (Leave blank for all orders)
            </p>
            <Input
              label="Customer-Specific Emails (Comma-separated)"
              value={form.applicableEmailsText}
              onChange={(e) => setForm({ ...form, applicableEmailsText: e.target.value })}
              placeholder="vip@example.com, client@example.com"
            />
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-medium text-espresso-700">
                  Category-Specific ({form.applicableCategories.length} selected)
                </p>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-beige-200 p-2 text-xs">
                  {categories.map((cat) => (
                    <label key={cat._id} className="flex items-center gap-2 py-0.5">
                      <input
                        type="checkbox"
                        checked={form.applicableCategories.includes(String(cat._id))}
                        onChange={() => toggleSelection('applicableCategories', cat._id)}
                        className="h-3.5 w-3.5 rounded border-beige-300"
                      />
                      <span>{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-espresso-700">
                  Product-Specific ({form.applicableProducts.length} selected)
                </p>
                <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-beige-200 p-2 text-xs">
                  {products.map((prod) => (
                    <label key={prod._id} className="flex items-center gap-2 py-0.5">
                      <input
                        type="checkbox"
                        checked={form.applicableProducts.includes(String(prod._id))}
                        onChange={() => toggleSelection('applicableProducts', prod._id)}
                        className="h-3.5 w-3.5 rounded border-beige-300"
                      />
                      <span className="truncate">{prod.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => back()}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating || updating}>
              {editingCoupon ? 'Save Changes' : 'Create Coupon'}
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-5">
      <SeoHead title="Coupons — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Coupons &amp; Discounts</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Manage promo codes, automatic discounts, BXGY offers, targeting, and utilization analytics.
          </p>
        </div>
        <Button variant="primary" onClick={() => openPage('add')}>
          <Plus className="h-4 w-4" />
          Create Coupon
        </Button>
      </div>

      {/* Performance Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Total Coupons</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {summary.totalCoupons ?? coupons.length}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Total Redemptions</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {summary.totalRedemptions ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Discount Utilized</p>
          <p className="mt-1 text-xl font-semibold text-emerald-700">
            {formatInr(summary.totalDiscountUtilizedPaise ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Generated Revenue</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {formatInr(summary.totalGeneratedRevenuePaise ?? 0)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige-200">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('coupons')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'coupons'
                ? 'border-espresso-900 text-espresso-900'
                : 'border-transparent text-espresso-600 hover:text-espresso-900'
            }`}
          >
            <Tag className="h-4 w-4" />
            Coupons &amp; Offers
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'history'
                ? 'border-espresso-900 text-espresso-900'
                : 'border-transparent text-espresso-600 hover:text-espresso-900'
            }`}
          >
            <History className="h-4 w-4" />
            Usage History ({usageHistory.length})
          </button>
        </div>

        {tab === 'coupons' && (
          <div className="w-44 pb-1">
            <SelectDropdown
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: 'All Non-Archived' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
                { value: 'expired', label: 'Expired' },
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'archived', label: 'Archived' },
              ]}
            />
          </div>
        )}
      </div>

      {tab === 'coupons' ? (
        <DataTable
          columns={columns}
          data={filteredCoupons}
          isLoading={isLoading}
          emptyTitle="No coupons found"
          emptyDescription="Create percentage, flat INR, free shipping, or Buy X Get Y offers."
        />
      ) : (
        <DataTable
          columns={historyColumns}
          data={usageHistory}
          isLoading={isLoading}
          emptyTitle="No coupon usage recorded yet"
          emptyDescription="Orders placed with promotional codes will appear here."
        />
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Delete"
        description={`Delete coupon "${deleteTarget?.code}" permanently?`}
      >
        <div className="flex justify-end gap-2 pt-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={deleting} onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
