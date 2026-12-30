import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useGetAdminPaymentsQuery,
  useReconcilePaymentsMutation,
} from '../../features/customer/orderApi.js';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'created', label: 'Created' },
  { value: 'captured', label: 'Captured' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const METHOD_OPTIONS = [
  { value: '', label: 'All Methods' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'netbanking', label: 'Netbanking' },
  { value: 'cod', label: 'COD' },
];

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function AdminPaymentsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [method, setMethod] = useState('');

  const { data, isLoading } = useGetAdminPaymentsQuery({ status, method });
  const [reconcile, { isLoading: reconciling }] = useReconcilePaymentsMutation();

  const payments = data?.data?.payments || [];

  const handleReconcile = async () => {
    try {
      const res = await reconcile().unwrap();
      toast.success(
        `Checked ${res.data.checked} pending payment(s), reconciled ${res.data.reconciledCount}`
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Reconciliation failed');
    }
  };

  const columns = [
    {
      key: 'order',
      header: 'Order',
      render: (row) => (
        <span className="font-semibold text-espresso-900">
          {row.order?.orderNumber || '—'}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => row.user?.name || '—',
    },
    {
      key: 'method',
      header: 'Method',
      render: (row) => <span className="uppercase">{row.method}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => formatInr(row.amountPaise),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          variant={
            row.status === 'captured'
              ? 'sage'
              : row.status === 'failed'
                ? 'danger'
                : 'tan'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'gatewayId',
      header: 'Razorpay Ref',
      render: (row) => (
        <span className="font-mono text-xs text-espresso-700">
          {row.razorpayPaymentId || row.razorpayOrderId || 'COD'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Payments — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Payment Transactions</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Monitor UPI, card, and COD transactions and reconcile pending payments.
          </p>
        </div>

        <Button variant="secondary" isLoading={reconciling} onClick={handleReconcile}>
          <RefreshCw className="h-4 w-4" />
          Reconcile Pending
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="w-44">
          <SelectDropdown
            value={status}
            onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
            options={STATUS_OPTIONS}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            options={METHOD_OPTIONS}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={payments}
        isLoading={isLoading}
        emptyTitle="No payment transactions"
        emptyDescription="Payment records will appear here as customers place orders."
      />
    </div>
  );
}
