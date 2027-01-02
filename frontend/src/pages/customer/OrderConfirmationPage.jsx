import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Package, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge } from '../../components/common/index.js';
import { ErrorState } from '../../components/FeedbackStates.jsx';
import { useGetOrderByIdQuery } from '../../features/customer/orderApi.js';
import { trackPurchase } from '../../utils/analytics.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function OrderConfirmationPage() {
  const copy = useStoreCopy('OrderConfirmation');

  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(id);
  const order = data?.data?.order;

  useEffect(() => {
    if (order?.orderNumber && !['pending_payment', 'cancelled'].includes(order.status)) {
      trackPurchase(order);
    }
  }, [order?.orderNumber, order?.status]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl py-16">
        <div className="rounded-2xl border border-beige-200 bg-[#FAF6F0] p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 animate-pulse text-emerald-700" />
          <p className="mt-3 text-sm font-medium text-espresso-700">{copy.loadingConfirmation}</p>
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="py-16">
        <ErrorState title={copy.orderNotFound} onRetry={refetch} />
      </div>
    );
  }

  if (['pending_payment', 'cancelled'].includes(order.status)) {
    return <Navigate to={`/orders/${id}`} replace />;
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const addr = order.shippingAddress;

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl py-5 [overflow-wrap:anywhere] [&_p]:text-left sm:py-12">
      <SeoHead title={`Order Confirmed ${order.orderNumber} — Tummala Group`} noindex />

      {/* Top Atelier Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-leather-600">
            Tummala Atelier · Order Confirmed
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-espresso-900 sm:text-3xl">
            {copy.thankYouForYourOrder}
          </h1>
        </div>
        <Badge variant="sage">{order.status.replace(/_/g, ' ')}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Confirmation & Next Steps */}
        <div className="min-w-0 lg:col-span-7">
          <div className="sm:rounded-2xl sm:border sm:border-beige-200 sm:bg-white sm:shadow-sm">
            <div className="border-b border-black/10 pb-5 sm:rounded-t-2xl sm:bg-[#FAF6F0] sm:px-8 sm:pt-6">
              <div className="flex items-start gap-4">
                <div className="hidden h-12 w-12 shrink-0 sm:flex items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-700 shadow-xs">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-espresso-600">
                      Order Reference
                    </span>
                    <span className="min-w-0 font-mono text-sm font-semibold text-espresso-900">
                      {order.orderNumber}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-espresso-700">
                    {copy.order} <strong className="text-espresso-900">{order.orderNumber}</strong>{' '}
                    {copy.is} confirmed. Our craft team is preparing your handcrafted leather pieces
                    for dispatch.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 pt-5 sm:p-8">
              {/* Highlighted Total */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-espresso-500">
                    {copy.totalPaidPayable}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold tracking-tight text-espresso-900">
                    {formatInr(order.pricing?.grandTotalPaise)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Confirmed
                </div>
              </div>

              {/* Next Steps */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span className="text-xs font-medium text-espresso-700">Order Confirmed</span>
                </div>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="h-4 w-4 shrink-0 text-leather-600" />
                  <span className="text-xs font-medium text-espresso-700">Atelier Inspection</span>
                </div>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Truck className="h-4 w-4 shrink-0 text-leather-600" />
                  <span className="text-xs font-medium text-espresso-700">Insured Dispatch</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                <Link
                  to={`/orders/${order._id}`}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-espresso-900 px-3 py-3 text-center text-sm font-semibold uppercase tracking-wide text-ivory-50 hover:bg-leather-700"
                >
                  <Package className="h-4 w-4 shrink-0" />
                  {copy.viewOrderDetails}
                </Link>
                <Link
                  to="/shop"
                  className="flex min-h-12 items-center justify-center px-3 py-3 text-center text-sm font-medium text-espresso-800 underline underline-offset-4 hover:text-espresso-900"
                >
                  {copy.continueShopping}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="min-w-0 lg:col-span-5">
          <div className="border-t border-black/10 pt-5 sm:rounded-2xl sm:border sm:border-beige-200 sm:bg-[#FAF6F0]/70 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-espresso-900">
              Order Summary
            </h2>

            {items.length > 0 && (
              <ul className="mt-4 divide-y divide-beige-200">
                {items.map((item, idx) => {
                  const thumb =
                    item.imageUrl ||
                    item.image ||
                    item.productImage ||
                    item.product?.images?.[0]?.url ||
                    resolveLeatherImage({
                      name: item.productName || item.title || item.name,
                      slug: item.productSlug,
                    });
                  const title = item.title || item.productName || item.name || 'Leather Piece';
                  const qty = item.quantity || 1;
                  const lineTotal =
                    item.lineTotalPaise ?? (item.unitPricePaise || item.pricePaise || 0) * qty;
                  return (
                    <li key={item._id || item.sku || idx} className="flex items-center gap-3 py-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-beige-200 bg-white">
                        {thumb ? (
                          <img src={thumb} alt={title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-espresso-400">
                            Atelier
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-espresso-900">{title}</p>
                        <p className="mt-0.5 text-xs text-espresso-600">
                          {[item.color, item.size].filter(Boolean).join(' · ') || 'Standard'} ×{' '}
                          {qty}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-espresso-900">
                        {formatInr(lineTotal)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-4 space-y-2 border-t border-beige-200 pt-4 text-sm">
              {order.pricing?.subtotalPaise != null && (
                <div className="flex justify-between text-espresso-600">
                  <span>Subtotal</span>
                  <span>{formatInr(order.pricing.subtotalPaise)}</span>
                </div>
              )}
              {order.pricing?.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>−{formatInr(order.pricing.discountPaise)}</span>
                </div>
              )}
              {order.pricing?.shippingPaise != null && (
                <div className="flex justify-between text-espresso-600">
                  <span>Shipping</span>
                  <span>
                    {order.pricing.shippingPaise === 0
                      ? 'Complimentary'
                      : formatInr(order.pricing.shippingPaise)}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap justify-between gap-2 border-t border-beige-200 pt-3 text-base font-semibold text-espresso-900">
                <span>{copy.totalPaidPayable}</span>
                <span>{formatInr(order.pricing?.grandTotalPaise)}</span>
              </div>
            </div>

            {addr && (
              <div className="mt-5 border-t border-black/10 pt-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-espresso-600">
                  <MapPin className="h-3.5 w-3.5 text-leather-600" />
                  {copy.deliveringTo}
                </div>
                {addr.fullName && (
                  <p className="mt-1.5 text-sm font-medium text-espresso-900">{addr.fullName}</p>
                )}
                <p className="mt-0.5 text-xs leading-relaxed text-espresso-600">
                  {[addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                </p>
                {addr.phone && (
                  <p className="mt-1 text-xs text-espresso-500">Mobile: {addr.phone}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
