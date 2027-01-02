import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../common/Button.jsx';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import { useInitiatePaymentMutation, useVerifyPaymentMutation } from '../../features/customer/orderApi.js';
import { loadRazorpayScript } from '../../utils/loadRazorpay.js';

export default function PayOrderButton({ order, fullWidth = false }) {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const [initiate] = useInitiatePaymentMutation();
  const [verify] = useVerifyPaymentMutation();
  const [busy, setBusy] = useState(false);

  if (order.status !== 'pending_payment' || !['created', 'failed'].includes(order.paymentStatus)) {
    return null;
  }

  async function pay() {
    if (busy) return;
    setBusy(true);
    try {
      const [{ data: session }, ready] = await Promise.all([
        initiate({ orderId: order._id }).unwrap(),
        loadRazorpayScript(),
      ]);
      if (!session.keyId || !session.razorpayOrderId?.startsWith('order_') ||
          session.mode === 'test_simulated' || !ready) {
        throw new Error('Razorpay is unavailable. Please try again later.');
      }
      const checkout = new window.Razorpay({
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
        modal: { ondismiss: () => setBusy(false) },
        handler: async (response) => {
          try {
            await verify({
              orderId: order._id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }).unwrap();
            toast.success(session.keyId.startsWith('rzp_test_')
              ? 'Test payment verified. No money was charged.'
              : 'Payment verified!');
            navigate(`/order-confirmation/${order._id}`, { replace: true });
          } catch (error) {
            toast.error(error?.data?.message || 'Check your order status before retrying payment.');
            navigate(`/orders/${order._id}`, { replace: true });
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.open();
    } catch (error) {
      setBusy(false);
      toast.error(error?.data?.message || error.message || 'Unable to open Razorpay.');
    }
  }

  return (
    <Button
      variant="editorial"
      size={fullWidth ? 'lg' : 'sm'}
      className={fullWidth ? 'w-full min-w-0 max-sm:px-3! whitespace-normal rounded-xl py-3.5 text-sm font-semibold tracking-wide shadow-sm' : ''}
      isLoading={busy}
      onClick={pay}
    >
      <ShieldCheck className="h-4 w-4 shrink-0" />
      <span className="min-w-0">Pay with Razorpay</span>
    </Button>
  );
}
