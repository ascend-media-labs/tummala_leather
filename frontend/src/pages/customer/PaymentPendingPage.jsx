import { useEffect, useState } from 'react';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, CreditCard, Lock, MapPin, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button } from '../../components/common/index.js';
import { ErrorState } from '../../components/FeedbackStates.jsx';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import {
  useCancelOrderMutation,
  useGetOrderByIdQuery,
  useInitiatePaymentMutation,
  useVerifyPaymentMutation,
} from '../../features/customer/orderApi.js';
import { loadRazorpayScript } from '../../utils/loadRazorpay.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function useReservationCountdown(createdAt) {
  const [remainingSec, setRemainingSec] = useState(null);

  useEffect(() => {
    if (!createdAt) return undefined;
    const expiresAt = new Date(createdAt).getTime() + 15 * 60 * 1000;
    const tick = () => {
      const diff = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [createdAt]);

  if (remainingSec === null) return null;
  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function PaymentPendingPage() {
  const copy = useStoreCopy('PaymentPending');

  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(id);
  const [initiatePayment, { isLoading: initiating }] = useInitiatePaymentMutation();
  const [verifyPayment, { isLoading: verifying }] = useVerifyPaymentMutation();
  const [cancelOrder, { isLoading: cancelling }] = useCancelOrderMutation();

  const order = data?.data?.order;
  const countdown = useReservationCountdown(order?.createdAt);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl py-16">
        <div className="rounded-2xl border border-beige-200 bg-[#FAF6F0] p-10 text-center">
          <Clock className="mx-auto h-8 w-8 animate-pulse text-leather-500" />
          <p className="mt-3 text-sm font-medium text-espresso-700">{copy.loadingPaymentStatus}</p>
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

  const handlePayNow = async () => {
    try {
      const initRes = await initiatePayment({ orderId: order._id }).unwrap();
      const session = initRes.data;

      if (session.mode === 'test_gateway' && session.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          toast.error('Unable to load Razorpay Checkout');
          return;
        }

        const rzp = new window.Razorpay({
          key: session.keyId,
          amount: session.amountPaise,
          currency: session.currency,
          name: 'Tummala Group',
          description: `Order ${session.orderNumber}`,
          order_id: session.razorpayOrderId,
          prefill: {
            name: user?.name || order.shippingAddress?.fullName,
            email: user?.email,
            contact: order.shippingAddress?.phone,
          },
          theme: { color: '#010101' },
          handler: async (response) => {
            try {
              await verifyPayment({
                orderId: order._id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }).unwrap();
              toast.success('Payment verified!');
              navigate(`/order-confirmation/${order._id}`, { replace: true });
            } catch {
              navigate(`/payment-failed/${order._id}`, { replace: true });
            }
          },
          modal: {
            ondismiss: () => toast('Payment window closed. You can retry safely.'),
          },
        });
        rzp.open();
        return;
      }

      // Simulated test mode when Razorpay test keys are not yet configured in backend/.env
      await verifyPayment({
        orderId: order._id,
        razorpayOrderId: session.razorpayOrderId,
        razorpayPaymentId: `pay_test_${Date.now()}`,
        razorpaySignature: 'test_mode_signature',
      }).unwrap();
      toast.success('Payment verified (Razorpay Test Simulation)');
      navigate(`/order-confirmation/${order._id}`, { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Payment verification failed');
      navigate(`/payment-failed/${order._id}`, { replace: true });
    }
  };

  const handleCancel = async () => {
    try {
      await cancelOrder(order._id).unwrap();
      toast.success('Order cancelled and reservation released');
      navigate('/cart', { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to cancel');
    }
  };

  const items = Array.isArray(order.items) ? order.items : [];
  const addr = order.shippingAddress;

  return (
    <div className="mx-auto max-w-5xl py-8 sm:py-12">
      <SeoHead title={`Complete Payment ${order.orderNumber} — Tummala Group`} />

      {/* Top Atelier Checkout Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-leather-600">
            Tummala Atelier · Secure Checkout
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-espresso-900 sm:text-3xl">
            {copy.paymentPending}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          {countdown && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              Reserved {countdown}
            </span>
          )}
          <Badge variant="tan">{order.status.replace(/_/g, ' ')}</Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Payment Action Card */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-beige-200 bg-white shadow-sm">
            <div className="border-b border-beige-200 bg-gradient-to-br from-[#FAF6F0] via-[#F6EFE4] to-[#EFE5D6] px-6 py-6 sm:px-8">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-leather-200 bg-white text-leather-600 shadow-xs">
                  <Clock className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-espresso-600">
                      Order Reference
                    </span>
                    <span className="rounded-md bg-white/90 px-2 py-0.5 font-mono text-xs font-semibold text-espresso-900 ring-1 ring-beige-300">
                      {order.orderNumber}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-espresso-700">
                    {copy.order} <strong className="text-espresso-900">{order.orderNumber}</strong>{' '}
                    {copy.hasReservedYourLeatherItemsFor}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              {/* Amount & Security Highlights */}
              <div className="flex items-center justify-between rounded-xl border border-beige-200 bg-[#FCF9F4] px-5 py-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-espresso-500">
                    {order.pricing?.codAdvancePaise > 0
                      ? `${order.pricing.codAdvancePercent}% COD Advance Due Now`
                      : 'Total Amount Due'}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold tracking-tight text-espresso-900">
                    {formatInr(
                      order.pricing?.codAdvancePaise > 0
                        ? order.pricing.codAdvancePaise
                        : order.pricing?.grandTotalPaise
                    )}
                  </p>
                  {order.pricing?.codAdvancePaise > 0 && (
                    <p className="mt-1 text-xs text-espresso-600">
                      Order Total: {formatInr(order.pricing?.grandTotalPaise)} • Balance on
                      Delivery: {formatInr(order.pricing?.codBalancePaise)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                  <Lock className="h-3.5 w-3.5" />
                  256-bit SSL
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-2.5 rounded-xl border border-beige-200/80 bg-white px-3.5 py-3">
                  <CreditCard className="h-4 w-4 shrink-0 text-leather-600" />
                  <span className="text-xs font-medium text-espresso-700">UPI, Cards & NetBanking</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-beige-200/80 bg-white px-3.5 py-3">
                  <PackageCheck className="h-4 w-4 shrink-0 text-leather-600" />
                  <span className="text-xs font-medium text-espresso-700">Stock Reserved for You</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-beige-200/80 bg-white px-3.5 py-3">
                  <Sparkles className="h-4 w-4 shrink-0 text-leather-600" />
                  <span className="text-xs font-medium text-espresso-700">Instant Confirmation</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-1">
                <Button
                  variant="editorial"
                  size="lg"
                  className="w-full rounded-xl py-3.5 text-sm font-semibold tracking-wide shadow-sm"
                  isLoading={initiating || verifying}
                  onClick={handlePayNow}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {copy.payWithRazorpayTestMode}
                </Button>

                <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full rounded-xl border-beige-300 text-espresso-700 hover:bg-beige-100 sm:w-auto"
                    isLoading={cancelling}
                    onClick={handleCancel}
                  >
                    {copy.cancelOrderReleaseStock}
                  </Button>
                  <Link
                    to="/orders"
                    className="text-center text-xs font-medium text-espresso-600 underline underline-offset-4 hover:text-espresso-900"
                  >
                    View My Orders
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-beige-200 bg-[#FAF6F0]/70 p-6 shadow-xs">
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
                        <p className="truncate text-sm font-medium text-espresso-900">{title}</p>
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
              <div className="flex justify-between border-t border-beige-200 pt-3 text-base font-semibold text-espresso-900">
                <span>Total Payable</span>
                <span>{formatInr(order.pricing?.grandTotalPaise)}</span>
              </div>
            </div>

            {addr && (
              <div className="mt-5 rounded-xl border border-beige-200 bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-espresso-600">
                  <MapPin className="h-3.5 w-3.5 text-leather-600" />
                  Delivering To
                </div>
                <p className="mt-1.5 text-sm font-medium text-espresso-900">{addr.fullName}</p>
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
