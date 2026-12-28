import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, MapPin, ShieldCheck, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Button, Card, Input } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import {
  useGetCartQuery,
  useLazyCheckPincodeQuery,
} from '../../features/customer/catalogApi.js';
import {
  useCreateAddressMutation,
  useGetAddressesQuery,
  useGetCheckoutQuoteMutation,
  usePlaceOrderMutation,
} from '../../features/customer/orderApi.js';
import { trackBeginCheckout } from '../../utils/analytics.js';

const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'),
  line1: z.string().trim().min(4, 'Address line 1 is required'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian pincode required'),
});

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const { data: cartData, isLoading: loadingCart } = useGetCartQuery();
  const { data: addrData } = useGetAddressesQuery();
  const [createAddress, { isLoading: savingAddress }] = useCreateAddressMutation();
  const [getCheckoutQuote, { data: quoteData }] = useGetCheckoutQuoteMutation();
  const [placeOrder, { isLoading: placingOrder }] = usePlaceOrderMutation();
  const [checkPincode, { data: pincodeData, isFetching: checkingPin }] = useLazyCheckPincodeQuery();

  const addresses = addrData?.data?.addresses || [];
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [notes, setNotes] = useState('');
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      setSelectedAddressId(addresses[0]._id);
      checkPincode(addresses[0].pincode);
      getCheckoutQuote({ pincode: addresses[0].pincode });
    }
  }, [addresses, selectedAddressId, checkPincode, getCheckoutQuote]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: user?.name || '',
      phone: user?.phone || '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
    },
  });

  const cart = cartData?.data;
  const items = cart?.items || [];
  const summary = quoteData?.data?.summary || cart?.summary || {};

  const handleSaveAddress = async (values) => {
    try {
      const res = await createAddress({ ...values, isDefault: addresses.length === 0 }).unwrap();
      setSelectedAddressId(res.data.address._id);
      checkPincode(res.data.address.pincode);
      setShowNewAddressForm(false);
      reset();
      toast.success('Shipping address saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save address');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select or add a shipping address');
      return;
    }

    trackBeginCheckout(items, summary.grandTotalPaise, cart?.appliedCoupon?.code);

    try {
      const res = await placeOrder({
        addressId: selectedAddressId,
        paymentMethod,
        channel: 'website',
        idempotencyKey,
        notes,
      }).unwrap();

      const { order } = res.data;

      if (paymentMethod === 'cod') {
        toast.success(`Order ${order.orderNumber} confirmed!`);
        navigate(`/order-confirmation/${order._id}`, { replace: true });
        return;
      }

      // Online payment: order stays pending_payment until gateway verification completes
      toast('Order created! Complete payment to confirm.');
      navigate(`/payment-pending/${order._id}`, { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Checkout failed');
    }
  };

  if (loadingCart) {
    return <p className="py-16 text-center text-sm text-espresso-700">Loading checkout...</p>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Your shopping bag is empty"
          description="Add handcrafted leather items to your bag before checking out."
          action={
            <Link to="/shop">
              <Button variant="editorial">Shop Collection</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead title="Checkout — Tummala Group" noindex />
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shopping Bag', to: '/cart' },
          { label: 'Checkout' },
        ]}
      />

      <h1 className="mt-4 border-b border-beige-200 pb-5 text-3xl font-semibold text-espresso-900">
        Checkout
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Customer Info */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-espresso-900">1. Customer Information</h2>
            <p className="mt-2 text-sm text-espresso-700">
              Signed in as <strong className="text-espresso-900">{user?.name}</strong> ({user?.email})
            </p>
          </Card>

          {/* Shipping Address + Pincode Check */}
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-espresso-900">
                <MapPin className="h-4 w-4 text-leather-600" />
                2. Shipping Address (Pan-India)
              </h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowNewAddressForm((prev) => !prev)}
              >
                {showNewAddressForm ? 'Cancel' : '+ Add New Address'}
              </Button>
            </div>

            {addresses.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr._id;
                  return (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr._id);
                        checkPincode(addr.pincode);
                      }}
                      className={`rounded-xl border p-4 text-left text-xs transition-all ${
                        selected
                          ? 'border-leather-600 bg-beige-100/70 ring-1 ring-leather-600'
                          : 'border-beige-200 bg-ivory-50 hover:bg-beige-100/40'
                      }`}
                    >
                      <p className="font-semibold text-espresso-900">
                        {addr.fullName} ({addr.label})
                      </p>
                      <p className="mt-1 text-espresso-700">
                        {addr.line1}, {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                      <p className="mt-1 text-espresso-700">Mobile: {addr.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {(showNewAddressForm || addresses.length === 0) && (
              <form
                onSubmit={handleSubmit(handleSaveAddress)}
                className="mt-5 grid gap-4 border-t border-beige-200 pt-5 sm:grid-cols-2"
              >
                <Input
                  label="Full Name"
                  {...register('fullName')}
                  error={errors.fullName?.message}
                />
                <Input
                  label="Mobile Number"
                  {...register('phone')}
                  placeholder="9876543210"
                  error={errors.phone?.message}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Address Line 1"
                    {...register('line1')}
                    error={errors.line1?.message}
                  />
                </div>
                <Input label="City" {...register('city')} error={errors.city?.message} />
                <Input label="State" {...register('state')} error={errors.state?.message} />
                <Input
                  label="Pincode"
                  {...register('pincode')}
                  placeholder="500033"
                  error={errors.pincode?.message}
                />
                <div className="flex items-end">
                  <Button type="submit" variant="primary" isLoading={savingAddress}>
                    Save Address
                  </Button>
                </div>
              </form>
            )}

            {pincodeData?.data && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-pastel-sage/10 px-4 py-2.5 text-xs text-pastel-sage">
                <Truck className="h-4 w-4" />
                <span>
                  {checkingPin
                    ? 'Checking delivery...'
                    : `Delivery available to ${pincodeData.data.pincode} in ${pincodeData.data.estimatedDaysMin}–${pincodeData.data.estimatedDaysMax} business days.`}
                </span>
              </div>
            )}
          </Card>

          {/* Payment Method */}
          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-espresso-900">
              <CreditCard className="h-4 w-4 text-leather-600" />
              3. Payment Method
            </h2>
            <p className="mt-1 text-xs text-espresso-700">
              Razorpay operates in <strong>Test Mode</strong> until live payments are approved.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: 'upi', label: 'UPI (Razorpay Test)' },
                { id: 'card', label: 'Card (Razorpay Test)' },
                { id: 'cod', label: 'Cash on Delivery' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`rounded-xl border px-4 py-3 text-left text-xs font-medium transition-all ${
                    paymentMethod === opt.id
                      ? 'border-espresso-900 bg-espresso-900 text-ivory-50'
                      : 'border-beige-200 bg-ivory-50 text-espresso-900 hover:bg-beige-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <Input
                label="Order Notes (Optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gift wrap or delivery instructions..."
              />
            </div>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24 space-y-4 p-6">
            <h2 className="text-xl font-semibold text-espresso-900">Order Summary</h2>
            <ul className="divide-y divide-beige-200 text-xs">
              {items.map((item) => (
                <li key={item.variantSku} className="flex justify-between gap-3 py-2.5">
                  <span className="text-espresso-800">
                    {item.product?.name} × {item.quantity}
                  </span>
                  <span className="font-medium text-espresso-900">
                    {formatInr(item.lineTotalPaise)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2 border-t border-beige-200 pt-3 text-sm">
              <div className="flex justify-between text-espresso-700">
                <span>Subtotal</span>
                <span>{formatInr(summary.subtotalPaise)}</span>
              </div>
              {summary.discountPaise > 0 && (
                <div className="flex justify-between text-pastel-sage">
                  <span>Discount ({cart?.appliedCouponCode})</span>
                  <span>-{formatInr(summary.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-espresso-700">
                <span>Shipping</span>
                <span>
                  {summary.shippingFeePaise === 0 ? (
                    <Badge variant="sage">FREE</Badge>
                  ) : (
                    formatInr(summary.shippingFeePaise)
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-beige-200 pt-3 text-base font-semibold text-espresso-900">
                <span>Grand Total</span>
                <span>{formatInr(summary.grandTotalPaise)}</span>
              </div>
            </div>

            <Button
              variant="editorial"
              size="lg"
              className="w-full"
              isLoading={placingOrder}
              onClick={handlePlaceOrder}
            >
              <ShieldCheck className="h-4 w-4" />
              Place Order ({formatInr(summary.grandTotalPaise)})
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
