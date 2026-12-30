import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Dialog, Input } from '../../components/common/index.js';
import {
  useCreateAdminRefundMutation,
  useGetAdminRefundsQuery,
  useReconcileAdminRefundsMutation,
} from '../../features/admin/adminApi.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function AdminRefundsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [amountInr, setAmountInr] = useState('');
  const [reason, setReason] = useState('Customer return approved');

  const [params] = useSearchParams();
  const filtered = params.get('status') === 'processed';
  const { data, isLoading } = useGetAdminRefundsQuery(filtered);
  const [createRefund, { isLoading: processing }] = useCreateAdminRefundMutation();
  const [reconcileRefunds, { isLoading: reconciling }] = useReconcileAdminRefundsMutation();
  const refunds = data?.data?.refunds || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createRefund({
        orderId,
        amountPaise: amountInr ? Math.round(Number(amountInr) * 100) : undefined,
        reason,
        idempotencyKey: `rfnd_${orderId}_${Date.now()}`,
      }).unwrap();
      toast.success('Refund processed (Test Mode)');
      setModalOpen(false);
      setOrderId('');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to process refund');
    }
  };

  const handleReconcile = async () => {
    try {
      const res = await reconcileRefunds().unwrap();
      toast.success(`Checked ${res.data.checked} refund(s), reconciled ${res.data.reconciledCount}`);
    } catch {
      toast.error('Reconciliation failed');
    }
  };

  const columns = [
    { key: 'order', header: 'Order', render: (r) => r.order?.orderNumber || '—' },
    { key: 'customer', header: 'Customer', render: (r) => r.user?.name || '—' },
    { key: 'amount', header: 'Amount', render: (r) => formatInr(r.amountPaise) },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'processed' ? 'sage' : r.status === 'failed' ? 'danger' : 'tan'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'ref',
      header: 'Gateway Ref',
      render: (r) => <span className="font-mono text-xs">{r.razorpayRefundId || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Refunds — Tummala Admin" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-espresso-900">Refunds</h1>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" isLoading={reconciling} onClick={handleReconcile}>
            <RefreshCw className="h-4 w-4" />
            Reconcile
          </Button>
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Issue Refund (Test)
          </Button>
        </div>
      </div>

      {filtered && (
        <div className="flex items-center gap-4 text-sm">
          <strong>Processed refunds</strong>
          <Link to="/admin/refunds" className="underline">Clear filter</Link>
        </div>
      )}
      <DataTable columns={columns} data={refunds} isLoading={isLoading} emptyTitle="No refunds issued" />

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} title="Issue Test Refund">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Order Object ID" value={orderId} onChange={(e) => setOrderId(e.target.value)} required />
          <Input label="Amount (₹, optional full)" type="number" value={amountInr} onChange={(e) => setAmountInr(e.target.value)} />
          <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={processing}>Process Refund</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
