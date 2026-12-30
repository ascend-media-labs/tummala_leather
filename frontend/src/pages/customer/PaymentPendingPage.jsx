import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card } from '../../components/common/index.js';
import { ErrorState } from '../../components/FeedbackStates.jsx';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import {
  useCancelOrderMutation,
  useGetOrderByIdQuery,
  useInitiatePaymentMutation,
  useVerifyPaymentMutation,
} from '../../features/customer/orderApi.js';
import { loadRazorpayScript } from '../../utils/loadRazorpay.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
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

  if (isLoading) {
    return (
      <p className="py-16 text-center text-sm text-espresso-700">{copy.loadingPaymentStatus}</p>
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

  return (
    <div className="py-14">
      <SeoHead title={`Complete Payment ${order.orderNumber} — Tummala Group`} />
      <Card className="p-8 text-center">
        <Clock className="mx-auto h-12 w-12 text-leather-500" />
        <h1 className="mt-4 text-2xl font-semibold text-espresso-900">{copy.paymentPending}</h1>
        <p className="mt-2 text-sm text-espresso-700">
          {copy.order} <strong>{order.orderNumber}</strong> {copy.hasReservedYourLeatherItemsFor}
        </p>

        <div className="mt-5 flex items-center justify-center gap-2">
          <Badge variant="tan">{order.status.replace(/_/g, ' ')}</Badge>
          <span className="text-base font-semibold text-espresso-900">
            {formatInr(order.pricing?.grandTotalPaise)}
          </span>
        </div>

        <div className="mt-8 space-y-3">
          <Button
            variant="editorial"
            size="lg"
            className="w-full"
            isLoading={initiating || verifying}
            onClick={handlePayNow}
          >
            <ShieldCheck className="h-4 w-4" />
            {copy.payWithRazorpayTestMode}
          </Button>
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            isLoading={cancelling}
            onClick={handleCancel}
          >
            {copy.cancelOrderReleaseStock}
          </Button>
        </div>
      </Card>
    </div>
  );
}
