import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import LeatherIcon from '../../components/common/LeatherIcon.jsx';
import { Badge, Breadcrumbs, Button, Card, Input } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import {
  useApplyCartCouponMutation,
  useGetCartQuery,
  useGetPublicCouponsQuery,
  useLazyCheckPincodeQuery,
  useRemoveCartCouponMutation,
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
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'),
  line1: z.string().trim().min(2, 'Address line 1 must be at least 2 characters'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian pincode required'),
});

function LeatherTruckIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 36 24" fill="none" className={className} aria-hidden="true">
      {/* Cargo box in stitched cognac leather */}
      <rect
        x="2"
        y="4"
        width="19"
        height="13"
        rx="2.5"
        fill="#A86B43"
        stroke="#F6EDE2"
        strokeWidth="1.2"
      />
      <rect
        x="4.2"
        y="6.2"
        width="14.6"
        height="8.6"
        rx="1.2"
        stroke="#F6EDE2"
        strokeWidth="0.7"
        strokeDasharray="1.8 1.4"
        opacity="0.75"
      />
      {/* Cab */}
      <path
        d="M21 8.5H27.4C28.4 8.5 29.3 9.1 29.8 10L32 13.6V16.5C32 17 31.6 17.4 31.1 17.4H21V8.5Z"
        fill="#8A522E"
        stroke="#F6EDE2"
        strokeWidth="1.2"
      />
      {/* Cab window */}
      <path d="M23 10.2H27.2L29 13.2H23V10.2Z" fill="#FAF4EC" opacity="0.9" />
      {/* Wheels */}
      <circle cx="9" cy="18.5" r="2.7" fill="#1C1410" stroke="#DAC9B3" strokeWidth="1.2" />
      <circle cx="26.5" cy="18.5" r="2.7" fill="#1C1410" stroke="#DAC9B3" strokeWidth="1.2" />
    </svg>
  );
}

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function CheckoutPage() {
  const copy = useStoreCopy('Checkout');

  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const { data: cartData, isLoading: loadingCart } = useGetCartQuery();
  const { data: addrData } = useGetAddressesQuery();
  const [createAddress, { isLoading: savingAddress }] = useCreateAddressMutation();
  const [getCheckoutQuote, { data: quoteData }] = useGetCheckoutQuoteMutation();
  const [placeOrder, { isLoading: placingOrder }] = usePlaceOrderMutation();
  const [applyCartCoupon, { isLoading: applyingCoupon }] = useApplyCartCouponMutation();
  const [removeCartCoupon, { isLoading: removingCoupon }] = useRemoveCartCouponMutation();
  const { data: publicCouponsData } = useGetPublicCouponsQuery();
  const [checkPincode, { data: pincodeData, isFetching: checkingPin }] = useLazyCheckPincodeQuery();

  const availableCoupons = publicCouponsData?.data?.coupons || [];

  const addresses = addrData?.data?.addresses || [];
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const checkoutStep = searchParams.get('step') === 'payment' ? 'payment' : 'address';
  const setCheckoutStep = (step) => {
    const next = new URLSearchParams(searchParams);
    if (step === 'payment') {
      next.set('step', 'payment');
    } else {
      next.delete('step');
    }
    setSearchParams(next);
  };
  const [showAllAddresses, setShowAllAddresses] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [truckRolling, setTruckRolling] = useState(false);
  const [couponInput, setCouponInput] = useState('');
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
      getCheckoutQuote({ pincode: addresses[0].pincode, state: addresses[0].state });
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
  const codCfg = quoteData?.data?.cod || {
    enabled: true,
    advancePercent: 20,
    minOrderPaise: 0,
    maxOrderPaise: 0,
    feePaise: 0,
    excludedPincodes: [],
  };
  const codEnabled = codCfg.enabled !== false;
  const isCod = paymentMethod === 'cod';
  const codFeePaise = isCod ? Math.max(0, Number(codCfg.feePaise || 0)) : 0;
  const payableTotalPaise = (summary.grandTotalPaise || 0) + codFeePaise;
  const codAdvancePercent = isCod
    ? Math.min(100, Math.max(0, Number(codCfg.advancePercent ?? 20)))
    : 0;
  const codAdvancePaise =
    isCod && codAdvancePercent > 0
      ? Math.round((payableTotalPaise * codAdvancePercent) / 100)
      : 0;
  const codBalancePaise = isCod ? Math.max(0, payableTotalPaise - codAdvancePaise) : 0;
  const selectedAddress = addresses.find((a) => a._id === selectedAddressId) || null;

  useEffect(() => {
    if (!codEnabled && paymentMethod === 'cod') {
      setPaymentMethod('upi');
    }
  }, [codEnabled, paymentMethod]);

  const handleContinueToPayment = () => {
    if (!selectedAddressId || !selectedAddress) {
      toast.error('Please select or add a delivery address first');
      return;
    }
    checkPincode(selectedAddress.pincode);
    getCheckoutQuote({ pincode: selectedAddress.pincode, state: selectedAddress.state });
    setCheckoutStep('payment');
  };

  const handleApplyCoupon = async (rawCode) => {
    const code = String(rawCode ?? couponInput).trim().toUpperCase();
    if (!code) {
      toast.error('Please enter a coupon code');
      return;
    }
    try {
      await applyCartCoupon(code).unwrap();
      setCouponInput('');
      if (selectedAddress?.pincode) {
        getCheckoutQuote({ pincode: selectedAddress.pincode });
      }
      toast.success(`Coupon ${code} applied`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to apply coupon');
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await removeCartCoupon().unwrap();
      if (selectedAddress?.pincode) {
        getCheckoutQuote({ pincode: selectedAddress.pincode });
      }
      toast.success('Coupon removed');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to remove coupon');
    }
  };

  const handleSaveAddress = async (values) => {
    try {
      const res = await createAddress({ ...values, isDefault: addresses.length === 0 }).unwrap();
      setSelectedAddressId(res.data.address._id);
      checkPincode(res.data.address.pincode);
      getCheckoutQuote({ pincode: res.data.address.pincode, state: res.data.address.state });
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
    if (truckRolling || placingOrder) return;

    setTruckRolling(true);
    await new Promise((r) => setTimeout(r, 700));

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

      if (order.status === 'confirmed') {
        toast.success(`Order ${order.orderNumber} confirmed!`);
        navigate(`/order-confirmation/${order._id}`, { replace: true });
        return;
      }

      // Online payment or COD advance: order stays pending_payment until gateway verification completes
      toast(
        paymentMethod === 'cod'
          ? `Order created! Pay ${codAdvancePercent}% COD advance to confirm.`
          : 'Order created! Complete payment to confirm.'
      );
      navigate(`/payment-pending/${order._id}`, { replace: true });
    } catch (err) {
      setTruckRolling(false);
      toast.error(err?.data?.message || 'Checkout failed');
    }
  };

  if (loadingCart) {
    return <p className="py-16 text-center text-sm text-espresso-700">{copy.loadingCheckout}</p>;
  }

  if (items.length === 0) {
    return (
      <div className="py-16">
        <EmptyState
          title={copy.yourShoppingBagIsEmpty}
          description={copy.addHandcraftedLeatherItemsToYour}
          action={
            <Link to="/shop">
              <Button variant="editorial">{copy.shopCollection}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="py-8">
      <SeoHead title="Checkout — Tummala Group" noindex />
      <Breadcrumbs
        items={[
          { label: copy.home, to: '/' },
          { label: copy.shoppingBag, to: '/cart' },
          { label: copy.checkout },
        ]}
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-beige-200 pb-5">
        <h1 className="text-3xl font-semibold text-espresso-900">{copy.checkout}</h1>
        <div className="flex items-center gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => setCheckoutStep('address')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors ${
              checkoutStep === 'address'
                ? 'bg-espresso-900 text-ivory-50'
                : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
            }`}
          >
            {checkoutStep === 'payment' ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <span>1.</span>
            )}
            Delivery Address
          </button>
          <span className="text-espresso-400">→</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
              checkoutStep === 'payment'
                ? 'bg-espresso-900 text-ivory-50'
                : 'bg-beige-100 text-espresso-500'
            }`}
          >
            <span>2.</span>
            Payment & Place Order
          </span>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* Customer Info */}
          <Card className="p-4 sm:p-6">
            <h2 className="text-base font-semibold text-espresso-900 sm:text-lg">
              {copy.text1CustomerInformation}
            </h2>
            <p className="mt-2 break-words text-sm text-espresso-700">
              {copy.signedInAs} <strong className="text-espresso-900">{user?.name}</strong> (
              {user?.email})
            </p>
          </Card>

          {checkoutStep === 'address' ? (
            /* Step 1: Shipping Address + Pincode Check */
            <Card className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-espresso-900">
                  <MapPin className="h-4 w-4 text-leather-600" />
                  {copy.text2ShippingAddressPanIndia}
                </h2>
                {showAllAddresses && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowNewAddressForm((prev) => !prev)}
                    >
                      {showNewAddressForm ? copy.cancel : '+ Add New Address'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setShowAllAddresses(false);
                        setShowNewAddressForm(false);
                      }}
                    >
                      Done
                    </Button>
                  </div>
                )}
              </div>

              {addresses.length > 0 && !showAllAddresses && selectedAddress && (
                <div className="mt-4 rounded-xl border border-leather-600 bg-beige-100/70 p-4 text-xs ring-1 ring-leather-600">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-espresso-900">
                      {selectedAddress.fullName} ({selectedAddress.label})
                    </p>
                    <span className="rounded-full bg-espresso-900 px-2 py-0.5 text-[10px] font-medium text-ivory-50">
                      Selected
                    </span>
                  </div>
                  <p className="mt-1 text-espresso-700">
                    {selectedAddress.line1}, {selectedAddress.city}, {selectedAddress.state} —{' '}
                    {selectedAddress.pincode}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-espresso-700">
                      {copy.mobile} {selectedAddress.phone}
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowAllAddresses(true)}
                    >
                      Change
                    </Button>
                  </div>
                </div>
              )}

              {addresses.length > 0 && showAllAddresses && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => {
                    const selected = selectedAddressId === addr._id;
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(addr._id);
                          setShowAllAddresses(false);
                          setShowNewAddressForm(false);
                          checkPincode(addr.pincode);
                          getCheckoutQuote({ pincode: addr.pincode, state: addr.state });
                        }}
                        className={`rounded-xl border p-4 text-left text-xs transition-all ${
                          selected
                            ? 'border-leather-600 bg-beige-100/70 ring-1 ring-leather-600'
                            : 'border-beige-200 bg-ivory-50 hover:bg-beige-100/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-espresso-900">
                            {addr.fullName} ({addr.label})
                          </p>
                          {selected && (
                            <span className="rounded-full bg-espresso-900 px-2 py-0.5 text-[10px] font-medium text-ivory-50">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-espresso-700">
                          {addr.line1}, {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                        <p className="mt-1 text-espresso-700">
                          {copy.mobile} {addr.phone}
                        </p>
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
                    label={copy.fullName}
                    {...register('fullName')}
                    error={errors.fullName?.message}
                  />
                  <Input
                    label={copy.mobileNumber}
                    {...register('phone')}
                    placeholder={copy.text9876543210}
                    error={errors.phone?.message}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label={copy.addressLine1}
                      {...register('line1')}
                      error={errors.line1?.message}
                    />
                  </div>
                  <Input label={copy.city} {...register('city')} error={errors.city?.message} />
                  <Input label={copy.state} {...register('state')} error={errors.state?.message} />
                  <Input
                    label={copy.pincode}
                    {...register('pincode')}
                    placeholder={copy.text500033}
                    error={errors.pincode?.message}
                  />
                  <div className="flex items-end">
                    <Button type="submit" variant="primary" isLoading={savingAddress}>
                      {copy.saveAddress}
                    </Button>
                  </div>
                </form>
              )}

              {pincodeData?.data && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-pastel-sage/10 px-4 py-2.5 text-xs text-pastel-sage">
                  <Truck className="h-4 w-4" />
                  <span>
                    {checkingPin
                      ? copy.checkingDelivery
                      : `Delivery available to ${pincodeData.data.pincode || selectedAddress?.pincode || ''} in ${pincodeData.data.estimatedDaysMin}–${pincodeData.data.estimatedDaysMax} business days.`}
                  </span>
                </div>
              )}

              <div className="mt-6 flex justify-end border-t border-beige-200 pt-4">
                <Button
                  variant="editorial"
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled={!selectedAddressId}
                  onClick={handleContinueToPayment}
                >
                  Continue to Payment
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {/* Confirmed Address Summary */}
              {selectedAddress && (
                <Card className="p-4 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Delivery Address Selected
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-espresso-900">
                        {selectedAddress.fullName} ({selectedAddress.label})
                      </p>
                      <p className="mt-0.5 text-xs text-espresso-700">
                        {selectedAddress.line1}, {selectedAddress.city}, {selectedAddress.state} —{' '}
                        {selectedAddress.pincode}
                      </p>
                      <p className="mt-0.5 text-xs text-espresso-600">
                        {copy.mobile} {selectedAddress.phone}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setCheckoutStep('address')}
                    >
                      Change Address
                    </Button>
                  </div>
                </Card>
              )}

              {/* Step 2: Payment Method */}
              <Card className="p-4 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-espresso-900 text-xs font-semibold text-ivory-50">
                    2
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-espresso-900">
                      {copy.text3PaymentMethod || 'Payment Method'}
                    </h2>
                    <p className="mt-0.5 text-xs text-espresso-600">
                      Choose Full Online Payment via Razorpay or Cash on Delivery.
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {/* Online Payment (Full) */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`w-full rounded-2xl border p-4 text-left transition-all ${
                      paymentMethod !== 'cod'
                        ? 'border-espresso-900 bg-[#FAF6F0]/80 ring-1 ring-espresso-900'
                        : 'border-beige-200 bg-white hover:border-beige-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8A4820]/30 bg-[#FAF4EC]">
                          <LeatherIcon name="card" className="h-6 w-6" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-espresso-900">
                              Online Payment (Full)
                            </span>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-200">
                              Fastest dispatch
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-espresso-600">
                            100% secure payment via UPI (GPay, PhonePe, Paytm), Credit/Debit Cards &
                            NetBanking.
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {['UPI / QR', 'PhonePe', 'Google Pay', 'Paytm', 'Cards & NetBanking'].map(
                              (chip) => (
                                <span
                                  key={chip}
                                  className="rounded-md border border-beige-200 bg-white px-2 py-0.5 text-[11px] font-medium text-espresso-700"
                                >
                                  {chip}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          paymentMethod !== 'cod'
                            ? 'border-espresso-900'
                            : 'border-beige-300'
                        }`}
                      >
                        {paymentMethod !== 'cod' && (
                          <span className="h-2.5 w-2.5 rounded-full bg-espresso-900" />
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Cash on Delivery (COD) */}
                  {codEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`w-full rounded-2xl border p-4 text-left transition-all ${
                        paymentMethod === 'cod'
                          ? 'border-espresso-900 bg-[#FAF6F0]/80 ring-1 ring-espresso-900'
                          : 'border-beige-200 bg-white hover:border-beige-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8A4820]/30 bg-[#FAF4EC]">
                            <LeatherIcon name="cod" className="h-6 w-6" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-espresso-900">
                                Cash on Delivery (COD)
                              </span>
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 ring-1 ring-amber-200">
                                {Number(codCfg.advancePercent ?? 20) > 0
                                  ? `${Number(codCfg.advancePercent ?? 20)}% Advance Online`
                                  : 'Pay on Delivery'}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-espresso-600">
                              {Number(codCfg.advancePercent ?? 20) > 0
                                ? `Pay ${Number(codCfg.advancePercent ?? 20)}% advance online via Razorpay now and the remaining ${100 - Number(codCfg.advancePercent ?? 20)}% on delivery.`
                                : 'Pay in cash or via UPI at your doorstep when your handcrafted parcel is delivered.'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            paymentMethod === 'cod'
                              ? 'border-espresso-900'
                              : 'border-beige-300'
                          }`}
                        >
                          {paymentMethod === 'cod' && (
                            <span className="h-2.5 w-2.5 rounded-full bg-espresso-900" />
                          )}
                        </span>
                      </div>
                    </button>
                  )}
                </div>

                <div className="mt-5">
                  <Input
                    label={copy.orderNotesOptional}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={copy.giftWrapOrDeliveryInstructions}
                  />
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Order Summary */}
        <div className="min-w-0 lg:col-span-4">
          <Card className="sticky top-24 space-y-4 p-4 sm:p-6">
            <h2 className="text-xl font-semibold text-espresso-900">{copy.orderSummary}</h2>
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

            {/* Coupons & Offers */}
            <div className="space-y-3 border-t border-beige-200 pt-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-espresso-900">
                <Tag className="h-3.5 w-3.5 text-leather-600" />
                Coupons &amp; offers
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="min-w-0 flex-1 rounded-xl border border-beige-300 bg-white px-3 py-2 text-xs text-espresso-900 placeholder:text-espresso-400 focus:border-espresso-900 focus:outline-none"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={applyingCoupon}
                  onClick={() => handleApplyCoupon(couponInput)}
                >
                  Apply
                </Button>
              </div>

              {cart?.appliedCouponCode && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <span>
                    Applied: <strong>{cart.appliedCouponCode}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={removingCoupon}
                    onClick={handleRemoveCoupon}
                    className="inline-flex items-center gap-1 font-medium text-emerald-800 hover:text-emerald-950"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              )}

              {availableCoupons.length > 0 && (
                <div className="space-y-2">
                  {availableCoupons.map((c) => {
                    const isApplied = cart?.appliedCouponCode === c.code;
                    const minInr = Math.round((c.minPurchasePaise || 0) / 100);
                    const fallbackDesc =
                      c.discountType === 'flat'
                        ? `Flat ₹${Math.round((c.discountValue || 0) / 100)} off${minInr > 0 ? ` on orders above ₹${minInr.toLocaleString('en-IN')}` : ''}`
                        : c.discountType === 'free_shipping'
                        ? `Free shipping${minInr > 0 ? ` on orders above ₹${minInr.toLocaleString('en-IN')}` : ''}`
                        : `${c.discountValue || 0}% off${minInr > 0 ? ` on orders above ₹${minInr.toLocaleString('en-IN')}` : ''}`;
                    return (
                      <div
                        key={c._id || c.code}
                        className="flex items-center justify-between gap-2 rounded-xl border border-beige-200 bg-[#FAF6F0]/60 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold tracking-wide text-espresso-900">
                            {c.code}
                          </p>
                          <p className="truncate text-[11px] text-espresso-600">
                            {c.description || fallbackDesc}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant={isApplied ? 'secondary' : 'outline'}
                          size="sm"
                          disabled={isApplied || applyingCoupon}
                          onClick={() => handleApplyCoupon(c.code)}
                        >
                          {isApplied ? 'Applied' : 'Apply'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-beige-200 pt-3 text-sm">
              <div className="flex justify-between text-espresso-700">
                <span>{copy.subtotal}</span>
                <span>{formatInr(summary.subtotalPaise)}</span>
              </div>
              {summary.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({cart?.appliedCouponCode})</span>
                  <span>-{formatInr(summary.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-espresso-700">
                <span>{copy.shipping}</span>
                <span>
                  {summary.shippingFeePaise === 0 ? (
                    <Badge variant="sage">{copy.free}</Badge>
                  ) : (
                    formatInr(summary.shippingFeePaise)
                  )}
                </span>
              </div>
              {codFeePaise > 0 && (
                <div className="flex justify-between text-espresso-700">
                  <span>COD Handling Fee</span>
                  <span>{formatInr(codFeePaise)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-beige-200 pt-3 text-base font-semibold text-espresso-900">
                <span>{copy.grandTotal}</span>
                <span>{formatInr(payableTotalPaise)}</span>
              </div>
              {isCod && codAdvancePaise > 0 && (
                <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                  <div className="flex justify-between font-semibold">
                    <span>{codAdvancePercent}% COD Advance Due Now</span>
                    <span>{formatInr(codAdvancePaise)}</span>
                  </div>
                  <div className="flex justify-between text-amber-900">
                    <span>Balance Payable on Delivery</span>
                    <span>{formatInr(codBalancePaise)}</span>
                  </div>
                </div>
              )}
            </div>

            {checkoutStep === 'address' ? (
              <Button
                variant="editorial"
                size="lg"
                className="w-full"
                disabled={!selectedAddressId}
                onClick={handleContinueToPayment}
              >
                Continue to Payment
              </Button>
            ) : (
              <button
                type="button"
                disabled={placingOrder || truckRolling}
                onClick={handlePlaceOrder}
                className="group relative flex w-full items-center justify-center overflow-hidden rounded-full bg-espresso-900 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-ivory-50 shadow-soft transition-all hover:bg-espresso-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-90"
              >
                <style>{`
                  @keyframes leatherTruckRoll {
                    0% { transform: translateX(-18px) translateY(0px); opacity: 1; }
                    25% { transform: translateX(35px) translateY(-1.5px); }
                    50% { transform: translateX(95px) translateY(0px); }
                    75% { transform: translateX(155px) translateY(-1.5px); }
                    100% { transform: translateX(230px) translateY(0px); opacity: 0.9; }
                  }
                `}</style>
                {truckRolling || placingOrder ? (
                  <div className="relative flex w-full items-center justify-center">
                    <span className="absolute inset-x-4 bottom-0 h-[1.5px] border-b border-dashed border-beige-300/40" />
                    <span
                      className="inline-flex items-center gap-2"
                      style={{ animation: 'leatherTruckRoll 0.95s ease-in-out infinite' }}
                    >
                      <LeatherTruckIcon className="h-6 w-8" />
                    </span>
                    <span className="ml-2 text-[11px] font-medium tracking-wider text-beige-200">
                      {paymentMethod === 'cod' ? 'Confirming Order...' : 'Dispatching to Razorpay...'}
                    </span>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-2.5">
                    <LeatherTruckIcon className="h-5 w-7 transition-transform duration-300 group-hover:translate-x-1" />
                    <span>
                      {isCod
                        ? codAdvancePaise > 0
                          ? `Pay ${codAdvancePercent}% COD Advance · ${formatInr(codAdvancePaise)}`
                          : `Place COD Order · ${formatInr(payableTotalPaise)}`
                        : `Pay with Razorpay · ${formatInr(payableTotalPaise)}`}
                    </span>
                  </span>
                )}
              </button>
            )}

            <p className="text-center text-[11px] leading-relaxed text-espresso-500">
              By placing your order, you agree to our{' '}
              <Link to="/terms-of-service" className="underline hover:text-espresso-800">
                Terms
              </Link>
              ,{' '}
              <Link to="/shipping-policy" className="underline hover:text-espresso-800">
                Shipping
              </Link>{' '}
              and{' '}
              <Link to="/returns-policy" className="underline hover:text-espresso-800">
                Refund
              </Link>{' '}
              policies.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
