import { useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../common/Button.jsx';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import { useInitiatePaymentMutation, useVerifyPaymentMutation } from '../../features/customer/orderApi.js';
import { loadRazorpayScript } from '../../utils/loadRazorpay.js';

export default function PayOrderButton({ order, mode, fullWidth = false }) {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const [initiate] = useInitiatePaymentMutation();
  const [verify] = useVerifyPaymentMutation();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const lastAttempt = useRef(null);
  const testMode = mode === 'test';

  if (order.status !== 'pending_payment' || !['created', 'failed'].includes(order.paymentStatus)) {
    return null;
  }

  async function pay() {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      const [{ data: session }, ready] = await Promise.all([
        initiate({ orderId: order._id, retry: lastAttempt.current === order._id }).unwrap(),
        loadRazorpayScript(),
      ]);
      if (!session.keyId || !session.razorpayOrderId?.startsWith('order_') ||
          session.mode === 'test_simulated' || !ready) {
        throw new Error('Razorpay is unavailable. Please try again later.');
      }
      const isTest = session.keyId.startsWith('rzp_test_');
      let verifying = false;
      let failure = '';
      const checkout = new window.Razorpay({
        key: session.keyId,
        amount: session.amountPaise,
        currency: session.currency,
        name: 'Tummala Group',
        description: `${isTest ? 'Test only · ' : ''}Order ${session.orderNumber}`,
        order_id: session.razorpayOrderId,
        prefill: {
          name: user?.name || order.shippingAddress?.fullName,
          email: user?.email,
          contact: order.shippingAddress?.phone,
        },
        theme: { color: '#010101' },
        modal: {
          ondismiss: () => {
            if (verifying) return;
            setBusy(false);
            setNotice(failure || 'Checkout closed. Check your payment status before retrying.');
          },
        },
        handler: async (response) => {
          if (verifying) return;
          verifying = true;
          setNotice('');
          try {
            await verify({
              orderId: order._id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }).unwrap();
            toast.success(isTest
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
      // Razorpay can retry inside the same modal. Never treat a failed attempt
      // as a final result or open a second checkout while that modal is active.
      checkout.on('payment.failed', ({ error }) => {
        if (verifying) return;
        const reason = error?.description || 'Payment was not completed.';
        failure = isTest
          ? `Test payment failed. ${reason} Try Netbanking and choose Success in the test window.`
          : `${reason} If money was debited, check My Orders before retrying.`;
      });
      lastAttempt.current = order._id;
      checkout.open();
    } catch (error) {
      setBusy(false);
      setNotice(error?.data?.message || error.message || 'Unable to open Razorpay.');
    }
  }

  return (
    <div className={fullWidth ? 'w-full' : 'max-w-xs'}>
      {testMode && fullWidth && (
        <p className="mb-3 text-left text-sm text-amber-900">
          Test mode only. No money will be charged. For Netbanking, select a bank and
          choose Success in the test window. Do not scan the QR code with a real payment app.
        </p>
      )}
      <Button
        variant="editorial"
        size={fullWidth ? 'lg' : 'sm'}
        className={fullWidth ? 'w-full min-w-0 max-sm:px-3! whitespace-normal rounded-xl py-3.5 text-sm font-semibold tracking-wide shadow-sm' : ''}
        isLoading={busy}
        onClick={pay}
      >
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span className="min-w-0">{testMode ? 'Test Razorpay payment' : 'Pay with Razorpay'}</span>
      </Button>
      {notice && <p role="status" className="mt-2 text-left text-sm text-amber-900">{notice}</p>}
    </div>
  );
}
