import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Power, Trash2 } from 'lucide-react';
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
} from '../../features/customer/catalogApi.js';

const couponFormSchema = z.object({
  code: z.string().trim().min(3, 'Min 3 characters').max(30),
  description: z.string().trim().max(250).optional(),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.coerce.number().int().positive('Must be positive'),
  minOrderInr: z.coerce.number().nonnegative().default(0),
  usageLimit: z.string().optional(),
  validFrom: z.string().min(1, 'Start date required'),
  validUntil: z.string().min(1, 'Expiry date required'),
});

export default function AdminCouponsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data, isLoading } = useGetAdminCouponsQuery();
  const [createCoupon, { isLoading: creating }] = useCreateCouponMutation();
  const [toggleStatus] = useToggleCouponStatusMutation();
  const [deleteCoupon] = useDeleteCouponMutation();

  const coupons = data?.data?.coupons || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(couponFormSchema),
    defaultValues: {
      code: '',
      description: '',
      discountType: 'percentage',
      discountValue: 10,
      minOrderInr: 0,
      usageLimit: '',
      validFrom: new Date().toISOString().slice(0, 10),
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    },
  });

  const onCreate = async (values) => {
    try {
      const discountValue =
        values.discountType === 'flat' ? values.discountValue * 100 : values.discountValue;

      await createCoupon({
        code: values.code.toUpperCase(),
        description: values.description,
        discountType: values.discountType,
        discountValue,
        minOrderPaise: Math.round(values.minOrderInr * 100),
        usageLimit: values.usageLimit ? Number(values.usageLimit) : null,
        validFrom: values.validFrom,
        validUntil: values.validUntil,
      }).unwrap();

      toast.success('Coupon created');
      reset();
      setModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create coupon');
    }
  };

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (row) => <span className="font-semibold text-espresso-900">{row.code}</span>,
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (row) =>
        row.discountType === 'percentage'
          ? `${row.discountValue}%`
          : `₹${Math.round(row.discountValue / 100)}`,
    },
    {
      key: 'usage',
      header: 'Redemptions',
      render: (row) => `${row.usedCount} / ${row.usageLimit ?? '∞'}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.isActive ? 'sage' : 'danger'}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleStatus(row._id)}
            aria-label={`Toggle ${row.code}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Power className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => deleteCoupon(row._id)}
            aria-label={`Delete ${row.code}`}
            className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Coupons — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Coupons & Discounts</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Manage promotional codes, minimum order rules, and redemption limits.
          </p>
        </div>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Coupon
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={coupons}
        isLoading={isLoading}
        emptyTitle="No coupons created yet"
        emptyDescription="Create percentage or fixed INR discount codes for customers."
      />

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Promo Coupon"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
          <Input
            label="Coupon Code"
            {...register('code')}
            placeholder="WELCOME10"
            error={errors.code?.message}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectDropdown
              label="Discount Type"
              {...register('discountType')}
              options={[
                { value: 'percentage', label: 'Percentage (%)' },
                { value: 'flat', label: 'Flat Amount (₹)' },
              ]}
            />
            <Input
              label="Value (% or ₹)"
              type="number"
              {...register('discountValue')}
              error={errors.discountValue?.message}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Min Order (₹)" type="number" {...register('minOrderInr')} />
            <Input label="Usage Limit (optional)" type="number" {...register('usageLimit')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Valid From" type="date" {...register('validFrom')} />
            <Input label="Valid Until" type="date" {...register('validUntil')} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Create Coupon
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
