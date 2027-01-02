import ActionPage, { useActionPage } from '../../components/common/ActionPage.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDocumentWithReauth } from '../../utils/fetchDocument.js';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, FileDown, MessageCircle, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Button, Card, Input } from '../../components/common/index.js';
import { ErrorState } from '../../components/FeedbackStates.jsx';
import { selectAccessToken } from '../../features/auth/authSlice.js';
import {
  useCancelOrderMutation,
  useCreateReturnRequestMutation,
  useGetOrderByIdQuery,
} from '../../features/customer/orderApi.js';

function getStepIndex(status) {
  if (status === 'delivered' || status === 'return_requested' || status === 'returned') return 3;
  if (status === 'shipped' || status === 'out_for_delivery') return 2;
  if (status === 'packed' || status === 'processing') return 1;
  if (status === 'confirmed') return 0;
  return -1;
}

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function OrderDetailPage() {
  const copy = useStoreCopy('OrderDetail');
  const PROGRESS_STEPS = [
    { key: 'confirmed', label: copy.confirmed },
    { key: 'packed', label: copy.packed },
    { key: 'shipped', label: copy.shipped },
    { key: 'delivered', label: copy.delivered },
  ];

  const { id } = useParams();
  const dispatch = useDispatch();
  const accessToken = useSelector(selectAccessToken);
  const csrfToken = useSelector((state) => state.auth?.csrfToken);
  const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(id);
  const [cancelOrder, { isLoading: cancelling }] = useCancelOrderMutation();
  const [createReturn, { isLoading: submittingReturn }] = useCreateReturnRequestMutation();

  const { action, openPage, back } = useActionPage();
  const [returnReason, setReturnReason] = useState('');
  const [returnDescription, setReturnDescription] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [selectedSkus, setSelectedSkus] = useState({});

  const order = data?.data?.order;
  const payment = data?.data?.payment;
  const shipment = data?.data?.shipment;

  const handleCancel = async () => {
    try {
      await cancelOrder(id).unwrap();
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to cancel order');
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      const html = await fetchDocumentWithReauth(`/orders/${id}/invoice`, {
        accessToken,
        csrfToken,
        dispatch,
      });
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice-${order.orderNumber}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Invoice downloaded');
    } catch (err) {
      toast.error(err?.message || 'Unable to download invoice');
    }
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!returnReason.trim()) {
      toast.error('Please enter a return reason');
      return;
    }
    try {
      const items = Object.entries(selectedSkus)
        .filter(([, qty]) => Number(qty) > 0)
        .map(([variantSku, quantity]) => ({ variantSku, quantity: Number(quantity) }));

      await createReturn({
        orderId: order._id,
        reason: returnReason.trim(),
        description: returnDescription.trim(),
        ...(items.length > 0 ? { items } : {}),
        ...(evidenceUrl.trim() ? { evidenceImages: [{ url: evidenceUrl.trim() }] } : {}),
      }).unwrap();
      toast.success('Return request submitted');
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to submit return request');
    }
  };

  if (isLoading) {
    return (
      <p className="py-16 text-center text-sm text-espresso-700">{copy.loadingOrderDetails}</p>
    );
  }

  if (isError || !order) {
    return (
      <div className="py-16">
        <ErrorState title={copy.orderNotFound} onRetry={refetch} />
      </div>
    );
  }

  const canCancel = ['pending_payment', 'confirmed', 'processing'].includes(order.status);
  const canReturn = order.status === 'delivered';
  const activeStep = getStepIndex(order.status);

  if (action === 'add' && canReturn)
    return (
      <ActionPage onBack={back} title={`Request Return — ${order.orderNumber}`}>
        <form onSubmit={handleSubmitReturn} className="space-y-4">
          <div className="space-y-2 rounded-xl border border-beige-200 p-3 text-xs">
            <p className="font-semibold text-espresso-900">
              {copy.selectItemsQuantityOptionalPartialReturn}
            </p>
            {order.items.map((item) => (
              <div key={item.variantSku} className="flex items-center justify-between gap-2">
                <span>
                  {item.productName} ({item.variantSku}
                  {copy.max} {item.quantity}
                </span>
                <input
                  type="number"
                  min={0}
                  max={item.quantity}
                  value={selectedSkus[item.variantSku] ?? item.quantity}
                  onChange={(e) =>
                    setSelectedSkus((prev) => ({
                      ...prev,
                      [item.variantSku]: Math.min(
                        item.quantity,
                        Math.max(0, Number(e.target.value))
                      ),
                    }))
                  }
                  className="w-16 rounded-lg border border-beige-300 px-2 py-1 text-center"
                />
              </div>
            ))}
          </div>
          <Input
            label={copy.reasonForReturn}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder={copy.sizeIssueDamagedItemEtc}
          />
          <Input
            label={copy.commentsOptional}
            value={returnDescription}
            onChange={(e) => setReturnDescription(e.target.value)}
            placeholder={copy.describeTheIssue}
          />
          <Input
            label={copy.evidenceImageUrlOptional}
            value={evidenceUrl}
            onChange={(e) => setEvidenceUrl(e.target.value)}
            placeholder={copy.https}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => back()}>
              {copy.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={submittingReturn}>
              {copy.submitReturnRequest}
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-6 py-8">
      <SeoHead title={`Order ${order.orderNumber} — Tummala Group`} />
      <Breadcrumbs
        items={[
          { label: copy.home, to: '/' },
          { label: copy.myOrders, to: '/account/orders' },
          { label: order.orderNumber },
        ]}
      />

      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 text-pastel-sage" />
          <div>
            <h1 className="text-2xl font-semibold text-espresso-900">
              {copy.order} {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-espresso-700">
              {copy.placedOn} {new Date(order.createdAt).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {order.status === 'pending_payment' ? (
            <>
              <Link to={`/payment-pending/${order._id}`}>
                <Badge variant="espresso" className="cursor-pointer hover:opacity-90">
                  {order.status.replace(/_/g, ' ')}
                </Badge>
              </Link>
              <Link to={`/payment-pending/${order._id}`}>
                <Button variant="editorial" size="sm">
                  <CreditCard className="h-4 w-4" />
                  Complete Payment
                </Button>
              </Link>
            </>
          ) : (
            <Badge variant="espresso">{order.status.replace(/_/g, ' ')}</Badge>
          )}
          <a
            href={`https://wa.me/${(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')}?text=${encodeURIComponent(
              `Hello Tummala Group, I need support for Order ${order.orderNumber}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="secondary" size="sm">
              <MessageCircle className="h-4 w-4" />
              {copy.orderSupport}
            </Button>
          </a>
          <Button variant="secondary" size="sm" onClick={handleDownloadInvoice}>
            <FileDown className="h-4 w-4" />
            {copy.invoice}
          </Button>
          {canReturn && (
            <Button variant="primary" size="sm" onClick={() => openPage('add')}>
              <RotateCcw className="h-4 w-4" />
              {copy.requestReturn}
            </Button>
          )}
          {canCancel && (
            <Button variant="danger" size="sm" isLoading={cancelling} onClick={handleCancel}>
              {copy.cancelOrder}
            </Button>
          )}
        </div>
      </Card>

      {/* Visual Order Progress Stepper */}
      {order.status !== 'cancelled' && (
        <Card className="p-6">
          <h2 className="mb-5 text-base font-semibold text-espresso-900">{copy.orderProgress}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-2">
            {PROGRESS_STEPS.map((step, idx) => {
              const reached = idx <= activeStep;
              return (
                <div key={step.key} className="text-center">
                  <div
                    className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                      reached
                        ? 'bg-leather-600 text-ivory-50'
                        : 'border border-beige-300 bg-ivory-100 text-espresso-700'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <p
                    className={`mt-2 text-xs font-medium ${
                      reached ? 'text-espresso-900' : 'text-espresso-700/70'
                    }`}
                  >
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-espresso-900">{copy.shippingAddress}</h2>
          <p className="mt-2 text-sm font-medium text-espresso-900">
            {order.shippingAddress.fullName}
          </p>
          <p className="mt-1 text-xs text-espresso-700">
            {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
            {order.shippingAddress.state} — {order.shippingAddress.pincode}
          </p>
          <p className="mt-1 text-xs text-espresso-700">
            {copy.mobile} {order.shippingAddress.phone}
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-espresso-900">{copy.paymentSummary}</h2>
          <p className="mt-2 text-xs text-espresso-700">
            {copy.method} <strong className="uppercase">{payment?.method || '—'}</strong>{' '}
            {copy.status} <strong>{order.paymentStatus}</strong>
          </p>
          <div className="mt-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>{copy.subtotal}</span>
              <span>{formatInr(order.pricing.subtotalPaise)}</span>
            </div>
            {order.pricing.discountPaise > 0 && (
              <div className="flex justify-between text-pastel-sage">
                <span>{copy.discount}</span>
                <span>-{formatInr(order.pricing.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold text-espresso-900">
              <span>{copy.grandTotal}</span>
              <span>{formatInr(order.pricing.grandTotalPaise)}</span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-espresso-900">{copy.deliveryTimeline}</h2>
        {shipment ? (
          <p className="mt-1 text-xs text-espresso-700">
            {copy.courier} <strong>{shipment.courierName || 'Shiprocket Partner'}</strong>{' '}
            {copy.awb} <span className="font-mono">{shipment.awbCode || 'Pending Assignment'}</span>
          </p>
        ) : (
          <p className="mt-1 text-xs text-espresso-700">{copy.shipmentWillBeDispatchedOnceOrder}</p>
        )}
        <ul className="mt-4 space-y-2 border-l-2 border-beige-300 pl-4 text-xs text-espresso-700">
          {(shipment?.trackingEvents?.length ? shipment.trackingEvents : order.timeline || []).map(
            (ev, idx) => (
              <li key={idx}>
                <strong className="text-espresso-900">{ev.status.replace(/_/g, ' ')}</strong> —{' '}
                {ev.description || ev.note}{' '}
                <span className="block text-[11px] opacity-75">
                  {new Date(ev.timestamp).toLocaleString('en-IN')}
                </span>
              </li>
            )
          )}
        </ul>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-espresso-900">{copy.items}</h2>
        <ul className="mt-4 divide-y divide-beige-200 text-sm">
          {order.items.map((item) => (
            <li key={item.variantSku} className="flex items-center justify-between gap-4 py-3">
              <div className="flex items-center gap-3">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-14 w-14 rounded-lg border border-beige-200 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-beige-200 bg-beige-100 text-[10px] text-espresso-700">
                    {copy.item}
                  </div>
                )}
                <div>
                  <Link
                    to={`/product/${item.productSlug}`}
                    className="font-serif font-semibold text-espresso-900 hover:text-leather-600"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-espresso-700">
                    {copy.sku} {item.variantSku} • {item.color} {copy.size} {item.size} {copy.qty}{' '}
                    {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-semibold text-espresso-900">
                {formatInr(item.lineTotalPaise)}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
