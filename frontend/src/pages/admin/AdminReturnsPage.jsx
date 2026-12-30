import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  Download,
  Eye,
  History,
  RotateCcw,
  Search,
  Truck,
  XCircle,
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
  useCreateAdminRefundMutation,
  useGetAdminProductsQuery,
  useGetAdminRefundsQuery,
  useGetAdminReturnsQuery,
  useGetAdminSettingsQuery,
  useUpdateAdminReturnStatusMutation,
  useUpdateAdminSettingsMutation,
} from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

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

export default function AdminReturnsPage() {
  const [tab, setTab] = useState('requests');
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [selectedRet, setSelectedRet] = useState(null);

  const [returnWindowDays, setReturnWindowDays] = useState(7);
  const [pickupCourier, setPickupCourier] = useState('');
  const [pickupTrackingId, setPickupTrackingId] = useState('');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [exchangeProductId, setExchangeProductId] = useState('');
  const [exchangeVariantSku, setExchangeVariantSku] = useState('');
  const [refundInr, setRefundInr] = useState('');
  const [refundReason, setRefundReason] = useState('Return approved refund');

  const { data, isLoading } = useGetAdminReturnsQuery();
  const { data: refundsData, isLoading: loadingRefunds } = useGetAdminRefundsQuery(false, {
    skip: tab !== 'refunds',
  });
  const { data: settingsData } = useGetAdminSettingsQuery();
  const { data: prodData } = useGetAdminProductsQuery({ page: 1, limit: 200 });

  const [updateStatus, { isLoading: updatingRet }] = useUpdateAdminReturnStatusMutation();
  const [createRefund, { isLoading: processingRefund }] = useCreateAdminRefundMutation();
  const [updateSettings, { isLoading: savingWindow }] = useUpdateAdminSettingsMutation();

  useEffect(() => {
    const days = settingsData?.data?.settings?.returnWindowDays;
    if (days !== undefined) setReturnWindowDays(days);
  }, [settingsData]);

  const allReturns = data?.data?.returns || [];
  const refunds = refundsData?.data?.refunds || [];
  const products = prodData?.data?.products || [];

  const returns = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return allReturns.filter((r) => {
      if (typeFilter && r.type !== typeFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (qLower) {
        const hay = [
          r.returnNumber,
          r.order?.orderNumber,
          r.user?.name,
          r.user?.email,
          r.reason,
          r.reverseAwbCode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [allReturns, typeFilter, statusFilter, q]);

  const selectedExchangeProduct = useMemo(
    () => products.find((p) => String(p._id) === String(exchangeProductId)),
    [products, exchangeProductId]
  );

  const openManage = (row) => {
    setSelectedRet(row);
    setPickupCourier(row.pickupCourier || 'Shiprocket Reverse');
    setPickupTrackingId(row.reverseAwbCode || '');
    setInspectionNotes(row.inspectionNotes || '');
    setAdminNotes(row.adminNotes || '');
    setExchangeProductId(row.exchangeProductId || '');
    setExchangeVariantSku(row.exchangeVariantSku || '');
    const itemSumPaise = (row.items || []).reduce(
      (s, it) => s + Number(it.unitPricePaise || 0) * Number(it.quantity || 1),
      0
    );
    const defaultPaise = itemSumPaise || row.order?.pricing?.grandTotalPaise || 0;
    setRefundInr(defaultPaise > 0 ? String(Math.round(defaultPaise / 100)) : '');
    setRefundReason(`Refund for ${row.returnNumber}`);
  };

  const handleAction = async (id, status, extra = {}) => {
    setBusyId(id);
    try {
      await updateStatus({ id, status, notifyCustomer: true, ...extra }).unwrap();
      toast.success(`Request updated to ${status.replace(/_/g, ' ')}`);
      if (selectedRet && selectedRet._id === id) {
        setSelectedRet((prev) => (prev ? { ...prev, status, ...extra } : null));
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update request');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!selectedRet) return;
    await handleAction(selectedRet._id, selectedRet.status, {
      pickupCourier,
      pickupTrackingId,
      inspectionNotes,
      adminNotes,
      exchangeProductId: exchangeProductId || undefined,
      exchangeVariantSku: exchangeVariantSku || undefined,
    });
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRet) return;
    const orderId = selectedRet.order?._id || selectedRet.order;
    const amountPaise = Math.round(Number(refundInr || 0) * 100);
    if (!orderId || amountPaise <= 0) {
      toast.error('Enter a valid refund amount');
      return;
    }
    try {
      await createRefund({
        orderId,
        returnRequestId: selectedRet._id,
        amountPaise,
        reason: refundReason || `Refund for ${selectedRet.returnNumber}`,
        idempotencyKey: `ret_rfnd_${selectedRet._id}_${Date.now()}`,
      }).unwrap();
      toast.success(`Refund of ₹${Math.round(amountPaise / 100)} processed & customer notified`);
      setSelectedRet(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to process refund');
    }
  };

  const handleSaveWindow = async (e) => {
    e.preventDefault();
    try {
      await updateSettings({ returnWindowDays: Number(returnWindowDays) }).unwrap();
      toast.success(`Return eligibility window set to ${returnWindowDays} days`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update eligibility period');
    }
  };

  const columns = [
    {
      key: 'returnNumber',
      header: 'Request ID',
      render: (r) => (
        <div>
          <p className="font-semibold text-espresso-900">{r.returnNumber}</p>
          <p className="text-[11px] capitalize text-espresso-600">
            {r.type || 'return'} • {formatDate(r.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'order',
      header: 'Order / Customer',
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-espresso-900">{r.order?.orderNumber || '—'}</p>
          <p className="text-espresso-600">{r.user?.name || '—'}</p>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Reason & Proof',
      render: (r) => (
        <div className="text-xs">
          <p className="max-w-[200px] truncate text-espresso-900" title={r.reason}>
            {r.reason}
          </p>
          {r.evidenceImages?.length > 0 && (
            <p className="text-[11px] text-leather-600">
              {r.evidenceImages.length} image(s) attached
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'pickup',
      header: 'Pickup / QC',
      render: (r) => (
        <div className="text-xs">
          <p className="font-mono text-espresso-800">{r.reverseAwbCode || 'No AWB'}</p>
          {r.stockRestored && <span className="text-[11px] text-emerald-700">Stock Restored</span>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          variant={
            r.status === 'completed'
              ? 'sage'
              : r.status === 'rejected'
                ? 'danger'
                : 'tan'
          }
        >
          {String(r.status || '').replace(/_/g, ' ')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => openManage(r)}>
            <Eye className="h-3.5 w-3.5" />
            Manage
          </Button>
          {r.status === 'requested' && (
            <>
              <Button
                variant="primary"
                size="sm"
                disabled={busyId === r._id}
                onClick={() => handleAction(r._id, 'approved')}
              >
                Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={busyId === r._id}
                onClick={() => handleAction(r._id, 'rejected')}
              >
                Reject
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const refundColumns = [
    {
      key: 'createdAt',
      header: 'Date',
      render: (r) => <span className="text-xs text-espresso-700">{formatDate(r.createdAt)}</span>,
    },
    { key: 'order', header: 'Order', render: (r) => r.order?.orderNumber || '—' },
    { key: 'customer', header: 'Customer', render: (r) => r.user?.name || '—' },
    { key: 'amount', header: 'Amount', render: (r) => formatInr(r.amountPaise) },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          variant={r.status === 'processed' ? 'sage' : r.status === 'failed' ? 'danger' : 'tan'}
        >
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
    <div className="space-y-5">
      <SeoHead title="Returns, Refunds & Exchanges — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">
            Returns, Refunds &amp; Exchange Management
          </h1>
          <p className="mt-1 text-sm text-espresso-700">
            Review supporting images, track reverse pickups, inspect QC, restock, exchange, and refund.
          </p>
        </div>

        {/* Return Eligibility Period Quick Config */}
        <form
          onSubmit={handleSaveWindow}
          className="flex items-end gap-2 rounded-xl border border-beige-200 bg-white px-3 py-2"
        >
          <div className="w-36">
            <Input
              label="Eligibility (Days)"
              type="number"
              min={0}
              max={60}
              value={returnWindowDays}
              onChange={(e) => setReturnWindowDays(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" isLoading={savingWindow}>
            Save Window
          </Button>
        </form>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige-200">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'requests'
                ? 'border-espresso-900 text-espresso-900'
                : 'border-transparent text-espresso-600 hover:text-espresso-900'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            Return &amp; Exchange Requests ({allReturns.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'refunds'
                ? 'border-espresso-900 text-espresso-900'
                : 'border-transparent text-espresso-600 hover:text-espresso-900'
            }`}
          >
            <History className="h-4 w-4" />
            Refund Transaction History
          </button>
        </div>

        {tab === 'refunds' && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToCsv('tummala-refunds-history.csv', refunds)}
            disabled={!refunds.length}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        )}
      </div>

      {tab === 'requests' ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
            <div className="min-w-[220px] flex-1">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search Return ID, Order ID, customer, or reason..."
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-40">
              <SelectDropdown
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                options={[
                  { value: '', label: 'All Types' },
                  { value: 'return', label: 'Returns' },
                  { value: 'exchange', label: 'Exchanges' },
                ]}
              />
            </div>
            <div className="w-44">
              <SelectDropdown
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'requested', label: 'Requested' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
                  { value: 'received', label: 'Received' },
                  { value: 'inspected', label: 'Inspected' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'rejected', label: 'Rejected' },
                ]}
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            data={returns}
            isLoading={isLoading}
            emptyTitle="No return or exchange requests"
          />
        </>
      ) : (
        <DataTable
          columns={refundColumns}
          data={refunds}
          isLoading={loadingRefunds}
          emptyTitle="No refund transactions yet"
        />
      )}

      {/* Detailed Return / Exchange / QC / Refund Modal */}
      <Dialog
        open={Boolean(selectedRet)}
        onClose={() => setSelectedRet(null)}
        title={`${selectedRet?.type === 'exchange' ? 'Exchange' : 'Return'} ${
          selectedRet?.returnNumber || ''
        }`}
      >
        {selectedRet && (
          <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1 text-xs">
            {/* Customer Reason & Supporting Images */}
            <div className="rounded-xl border border-beige-200 bg-beige-50/50 p-3">
              <p className="font-semibold text-espresso-900">
                Order: {selectedRet.order?.orderNumber || '—'} • Customer:{' '}
                {selectedRet.user?.name || '—'}
              </p>
              <p className="mt-1 text-espresso-800">
                <strong>Reason:</strong> {selectedRet.reason}
              </p>
              {selectedRet.description && (
                <p className="mt-1 text-espresso-700">{selectedRet.description}</p>
              )}
              {selectedRet.evidenceImages?.length > 0 && (
                <div className="mt-2">
                  <p className="mb-1 font-semibold text-espresso-700">Supporting Images:</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedRet.evidenceImages.map((img, i) => (
                      <a
                        key={i}
                        href={img.url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-16 w-16 overflow-hidden rounded-lg border border-beige-300 bg-white"
                      >
                        <img
                          src={img.url}
                          alt={`Evidence ${i + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Items */}
            <div className="rounded-xl border border-beige-200 p-3">
              <p className="mb-1.5 font-semibold uppercase tracking-wider text-espresso-700">
                Requested Items
              </p>
              {(selectedRet.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between py-1">
                  <span>
                    SKU: <span className="font-mono">{it.variantSku}</span> × {it.quantity}
                  </span>
                  <span className="font-semibold">{formatInr(it.unitPricePaise)}</span>
                </div>
              ))}
            </div>

            {/* Workflow Status Buttons */}
            <div className="flex flex-wrap gap-2 rounded-xl border border-beige-200 p-3">
              {selectedRet.status === 'requested' && (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleAction(selectedRet._id, 'approved')}
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    Approve Request
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleAction(selectedRet._id, 'rejected', { adminNotes })}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject Request
                  </Button>
                </>
              )}
              {selectedRet.status === 'approved' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleAction(selectedRet._id, 'pickup_scheduled')}
                >
                  <Truck className="h-3.5 w-3.5" />
                  Schedule Reverse Pickup
                </Button>
              )}
              {selectedRet.status === 'pickup_scheduled' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleAction(selectedRet._id, 'received')}
                >
                  Mark Item Received
                </Button>
              )}
              {selectedRet.status === 'received' && (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      handleAction(selectedRet._id, 'inspected', {
                        qcPassed: true,
                        inspectionNotes,
                      })
                    }
                  >
                    QC Pass &amp; Restore Stock
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      handleAction(selectedRet._id, 'inspected', {
                        qcPassed: false,
                        inspectionNotes,
                      })
                    }
                  >
                    QC Fail
                  </Button>
                </>
              )}
              {selectedRet.status === 'inspected' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleAction(selectedRet._id, 'completed')}
                >
                  Mark Completed
                </Button>
              )}
            </div>

            {/* Pickup Tracking, QC Notes & Exchange Selection */}
            <form onSubmit={handleSaveDetails} className="space-y-3 rounded-xl border border-beige-200 p-3">
              <p className="font-semibold uppercase tracking-wider text-espresso-700">
                Pickup Tracking, Inspection &amp; Exchange
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  label="Pickup Courier"
                  value={pickupCourier}
                  onChange={(e) => setPickupCourier(e.target.value)}
                />
                <Input
                  label="Pickup Tracking / AWB"
                  value={pickupTrackingId}
                  onChange={(e) => setPickupTrackingId(e.target.value)}
                />
              </div>
              <Input
                label="Inspection / QC Notes"
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
                placeholder="Condition upon receipt, tags intact, etc."
              />
              <Input
                label="Customer Notification / Admin Note"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
              />
              {selectedRet.type === 'exchange' && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <SelectDropdown
                    label="Exchange Product"
                    value={exchangeProductId}
                    onChange={(e) => {
                      setExchangeProductId(e.target.value);
                      setExchangeVariantSku('');
                    }}
                    options={[
                      { value: '', label: 'Select replacement product...' },
                      ...products.map((p) => ({ value: p._id, label: p.name })),
                    ]}
                  />
                  <SelectDropdown
                    label="Exchange Variant"
                    value={exchangeVariantSku}
                    onChange={(e) => setExchangeVariantSku(e.target.value)}
                    options={[
                      { value: '', label: 'Select variant...' },
                      ...(selectedExchangeProduct?.variants || []).map((v) => ({
                        value: v.sku,
                        label: `${v.sku} (${v.color} / ${v.size}) — Stock: ${v.stock}`,
                      })),
                    ]}
                  />
                </div>
              )}
              <Button type="submit" variant="secondary" size="sm" isLoading={updatingRet}>
                Save Details &amp; Notify Customer
              </Button>
            </form>

            {/* Full or Partial Refund */}
            {selectedRet.type !== 'exchange' && (
              <form
                onSubmit={handleRefundSubmit}
                className="space-y-3 rounded-xl border border-beige-200 p-3"
              >
                <p className="font-semibold uppercase tracking-wider text-espresso-700">
                  Issue Full or Partial Refund
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    label="Refund Amount (₹)"
                    type="number"
                    min={1}
                    value={refundInr}
                    onChange={(e) => setRefundInr(e.target.value)}
                    required
                  />
                  <Input
                    label="Refund Reason"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" isLoading={processingRefund}>
                  Process Refund &amp; Notify Customer
                </Button>
              </form>
            )}

            <div className="flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setSelectedRet(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
