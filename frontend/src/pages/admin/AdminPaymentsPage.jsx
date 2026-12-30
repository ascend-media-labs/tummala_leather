import { useSearchParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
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
  useGetAdminPaymentsQuery,
  useReconcilePaymentsMutation,
} from '../../features/customer/orderApi.js';
import { useCreateAdminRefundMutation } from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

const STATUS_OPTIONS = [
  { value: '', label: 'All Payment Statuses' },
  { value: 'captured', label: 'Successful (Captured)' },
  { value: 'pending', label: 'Pending Payments' },
  { value: 'authorized', label: 'Authorized' },
  { value: 'failed', label: 'Failed Payments' },
  { value: 'partially_refunded', label: 'Partially Refunded' },
  { value: 'refunded', label: 'Refunded Payments' },
];

const METHOD_OPTIONS = [
  { value: '', label: 'All Payment Methods' },
  { value: 'upi', label: 'UPI' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'card', label: 'Card' },
  { value: 'netbanking', label: 'Net Banking' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'cod', label: 'Cash on Delivery (COD)' },
];

const GATEWAY_OPTIONS = [
  { value: '', label: 'All Gateways' },
  { value: 'razorpay', label: 'Razorpay' },
  { value: 'cod', label: 'Cash on Delivery' },
  { value: 'manual', label: 'Manual' },
];

const SETTLEMENT_OPTIONS = [
  { value: '', label: 'All Settlement Statuses' },
  { value: 'pending', label: 'Pending Settlement' },
  { value: 'settled', label: 'Settled' },
  { value: 'not_applicable', label: 'N/A (COD)' },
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
  return new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const EXPORT_COLUMNS = [
  { key: '_id', label: 'Transaction ID' },
  { key: 'orderNumber', label: 'Order ID', getValue: (r) => r.order?.orderNumber || '' },
  { key: 'customer', label: 'Customer', getValue: (r) => r.user?.name || '' },
  { key: 'email', label: 'Email', getValue: (r) => r.user?.email || '' },
  { key: 'gateway', label: 'Gateway' },
  { key: 'method', label: 'Method' },
  {
    key: 'amountInr',
    label: 'Amount (INR)',
    getValue: (r) => ((r.amountPaise || 0) / 100).toFixed(2),
  },
  { key: 'status', label: 'Payment Status' },
  {
    key: 'refundInr',
    label: 'Refund Amount (INR)',
    getValue: (r) => ((r.refundAmountPaise || 0) / 100).toFixed(2),
  },
  { key: 'refundStatus', label: 'Refund Status' },
  {
    key: 'gatewayFeeInr',
    label: 'Gateway Charges (INR)',
    getValue: (r) => ((r.gatewayFeePaise || 0) / 100).toFixed(2),
  },
  { key: 'settlementStatus', label: 'Settlement Status' },
  { key: 'settlementId', label: 'Settlement ID' },
  {
    key: 'gatewayRef',
    label: 'Gateway Ref ID',
    getValue: (r) => r.razorpayPaymentId || r.razorpayOrderId || 'COD',
  },
  { key: 'failureReason', label: 'Failed Reason' },
  {
    key: 'createdAt',
    label: 'Date & Time',
    getValue: (r) => (r.createdAt ? new Date(r.createdAt).toISOString() : ''),
  },
];

const emptyFilters = {
  q: '',
  method: '',
  gateway: '',
  settlementStatus: '',
  minAmount: '',
  maxAmount: '',
  from: '',
  to: '',
};

export default function AdminPaymentsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [refundInr, setRefundInr] = useState('');
  const [refundReason, setRefundReason] = useState('Admin initiated refund');

  const queryArgs = useMemo(() => ({ status, ...filters }), [status, filters]);
  const { data, isLoading } = useGetAdminPaymentsQuery(queryArgs);
  const [reconcile, { isLoading: reconciling }] = useReconcilePaymentsMutation();
  const [createRefund, { isLoading: refunding }] = useCreateAdminRefundMutation();

  const payments = data?.data?.payments || [];
  const summary = data?.data?.summary || {};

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

  const openDetails = (row) => {
    setSelectedPayment(row);
    const remainingPaise = Math.max(0, (row.amountPaise || 0) - (row.refundAmountPaise || 0));
    setRefundInr(remainingPaise > 0 ? String(Math.round(remainingPaise / 100)) : '');
    setRefundReason('Admin initiated refund');
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPayment) return;
    const orderId = selectedPayment.order?._id || selectedPayment.order;
    const amountPaise = Math.round(Number(refundInr || 0) * 100);
    if (!orderId || amountPaise <= 0) {
      toast.error('Enter a valid refund amount');
      return;
    }
    try {
      await createRefund({
        orderId,
        amountPaise,
        reason: refundReason || 'Admin initiated refund',
      }).unwrap();
      toast.success(`Refund of ₹${Math.round(amountPaise / 100)} initiated`);
      setSelectedPayment(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to process refund');
    }
  };

  const columns = [
    {
      key: 'id',
      header: 'Transaction / Order',
      render: (row) => (
        <div>
          <p className="font-semibold text-espresso-900">
            {row.order?.orderNumber || '—'}
          </p>
          <p className="font-mono text-[11px] text-espresso-600">{String(row._id).slice(-10)}</p>
          <p className="text-[11px] text-espresso-600">{formatDate(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-espresso-900">{row.user?.name || '—'}</p>
          <p className="text-espresso-600">{row.user?.email || '—'}</p>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method / Gateway',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold uppercase text-espresso-900">
            {String(row.method || '—').replace(/_/g, ' ')}
          </p>
          <p className="capitalize text-espresso-600">{row.gateway || 'razorpay'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount / Refund',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-espresso-900">{formatInr(row.amountPaise)}</p>
          {row.refundAmountPaise > 0 && (
            <p className="text-emerald-700">
              Refunded: {formatInr(row.refundAmountPaise)} ({row.refundStatus})
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="space-y-1">
          <Badge
            variant={
              row.status === 'captured'
                ? 'sage'
                : row.status === 'failed'
                  ? 'danger'
                  : 'tan'
            }
          >
            {String(row.status || '').replace(/_/g, ' ')}
          </Badge>
          {row.failureReason && (
            <p className="max-w-[140px] truncate text-[11px] text-red-700" title={row.failureReason}>
              {row.failureReason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'settlement',
      header: 'Settlement / Ref',
      render: (row) => (
        <div className="text-xs">
          <p className="capitalize text-espresso-800">
            {String(row.settlementStatus || 'pending').replace(/_/g, ' ')}
          </p>
          <p className="font-mono text-[11px] text-espresso-600">
            {row.razorpayPaymentId || row.razorpayOrderId || 'COD'}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => openDetails(row)}>
          <Eye className="h-3.5 w-3.5" />
          Details
        </Button>
      ),
    },
  ];

  const remainingRefundablePaise = selectedPayment
    ? Math.max(0, (selectedPayment.amountPaise || 0) - (selectedPayment.refundAmountPaise || 0))
    : 0;
  const canRefund =
    selectedPayment &&
    ['captured', 'partially_refunded'].includes(selectedPayment.status) &&
    remainingRefundablePaise > 0;

  return (
    <div className="space-y-5">
      <SeoHead title="Payments — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Payment Management</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Monitor transactions, gateway references, settlements, reconciliation, and refunds.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToCsv('tummala-payments-report.csv', payments, EXPORT_COLUMNS)}
            disabled={!payments.length}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToExcel('tummala-payments-report.xls', payments, EXPORT_COLUMNS)}
            disabled={!payments.length}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button variant="primary" size="sm" isLoading={reconciling} onClick={handleReconcile}>
            <RefreshCw className="h-4 w-4" />
            Reconcile Pending
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-2xl border border-beige-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-espresso-600">Transactions</p>
          <p className="mt-1 text-lg font-semibold text-espresso-900">
            {summary.totalTransactions ?? payments.length}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-espresso-600">Captured</p>
          <p className="mt-1 text-lg font-semibold text-emerald-700">
            {formatInr(summary.capturedAmountPaise ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-espresso-600">Pending</p>
          <p className="mt-1 text-lg font-semibold text-amber-700">
            {summary.pendingCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-espresso-600">Failed</p>
          <p className="mt-1 text-lg font-semibold text-red-700">
            {summary.failedCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-espresso-600">Refunded</p>
          <p className="mt-1 text-lg font-semibold text-espresso-900">
            {formatInr(summary.refundedAmountPaise ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-espresso-600">Gateway Fees</p>
          <p className="mt-1 text-lg font-semibold text-espresso-900">
            {formatInr(summary.totalGatewayFeesPaise ?? 0)}
          </p>
        </div>
      </div>

      {/* Search & Primary Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
        <div className="min-w-[220px] flex-1">
          <Input
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="Search Transaction ID, Order ID, Gateway Ref, or Customer..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-48">
          <SelectDropdown
            value={status}
            onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {})}
            options={STATUS_OPTIONS}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={filters.method}
            onChange={(e) => setFilters({ ...filters, method: e.target.value })}
            options={METHOD_OPTIONS}
          />
        </div>
        <Button variant="secondary" size="sm" onClick={() => setShowFilters((p) => !p)}>
          <Filter className="h-4 w-4" />
          {showFilters ? 'Hide Filters' : 'More Filters'}
        </Button>
      </div>

      {/* Extended Payment Filters */}
      {showFilters && (
        <div className="grid gap-3 rounded-xl border border-beige-200 bg-beige-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectDropdown
            label="Payment Gateway"
            value={filters.gateway}
            onChange={(e) => setFilters({ ...filters, gateway: e.target.value })}
            options={GATEWAY_OPTIONS}
          />
          <SelectDropdown
            label="Settlement Status"
            value={filters.settlementStatus}
            onChange={(e) => setFilters({ ...filters, settlementStatus: e.target.value })}
            options={SETTLEMENT_OPTIONS}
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
          <div className="grid grid-cols-2 gap-2">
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
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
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

      <DataTable
        columns={columns}
        data={payments}
        isLoading={isLoading}
        emptyTitle="No payment transactions"
        emptyDescription="Transactions appear here as orders are paid or placed via COD."
      />

      {/* Transaction Details & Full/Partial Refund Modal */}
      <Dialog
        open={Boolean(selectedPayment)}
        onClose={() => setSelectedPayment(null)}
        title={`Transaction — ${selectedPayment?.order?.orderNumber || ''}`}
      >
        {selectedPayment && (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-2 gap-2 rounded-xl border border-beige-200 bg-beige-50/50 p-3">
              <div>
                <dt className="text-espresso-600">Transaction ID</dt>
                <dd className="font-mono font-medium text-espresso-900">{selectedPayment._id}</dd>
              </div>
              <div>
                <dt className="text-espresso-600">Date &amp; Time</dt>
                <dd className="font-medium text-espresso-900">
                  {formatDate(selectedPayment.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Customer</dt>
                <dd className="font-medium text-espresso-900">
                  {selectedPayment.user?.name || '—'} ({selectedPayment.user?.email || '—'})
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Gateway &amp; Method</dt>
                <dd className="font-medium uppercase text-espresso-900">
                  {selectedPayment.gateway} • {selectedPayment.method}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Gateway Reference ID</dt>
                <dd className="font-mono text-espresso-900">
                  {selectedPayment.razorpayPaymentId || selectedPayment.razorpayOrderId || 'COD'}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Gateway Charges</dt>
                <dd className="font-medium text-espresso-900">
                  {formatInr(selectedPayment.gatewayFeePaise || 0)}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Settlement Status</dt>
                <dd className="font-medium capitalize text-espresso-900">
                  {String(selectedPayment.settlementStatus || 'pending').replace(/_/g, ' ')}
                  {selectedPayment.settlementId ? ` (${selectedPayment.settlementId})` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Amount / Refunded</dt>
                <dd className="font-semibold text-espresso-900">
                  {formatInr(selectedPayment.amountPaise)} /{' '}
                  {formatInr(selectedPayment.refundAmountPaise || 0)}
                </dd>
              </div>
            </dl>

            {selectedPayment.failureReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-800">
                <strong>Failure Reason:</strong> {selectedPayment.failureReason}
              </div>
            )}

            {canRefund && (
              <form
                onSubmit={handleRefundSubmit}
                className="space-y-3 rounded-xl border border-beige-200 p-3"
              >
                <p className="font-semibold uppercase tracking-wider text-espresso-700">
                  Full or Partial Refund (Max {formatInr(remainingRefundablePaise)})
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    label="Refund Amount (₹)"
                    type="number"
                    min={1}
                    max={Math.round(remainingRefundablePaise / 100)}
                    value={refundInr}
                    onChange={(e) => setRefundInr(e.target.value)}
                    required
                  />
                  <Input
                    label="Reason"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" isLoading={refunding}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Process Refund
                </Button>
              </form>
            )}

            <div className="flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setSelectedPayment(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
