import CartItemImage from '../../components/customer/CartItemImage.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Button } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { selectIsAuthenticated } from '../../features/auth/authSlice.js';
import {
  removeGuestItem,
  selectGuestCartItems,
  updateGuestItemQty,
} from '../../features/customer/guestCartSlice.js';
import {
  useGetCartQuery,
  useRemoveFromCartMutation,
  useUpdateCartQuantityMutation,
} from '../../features/customer/catalogApi.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function CartPage() {
  const copy = useStoreCopy('Cart');

  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const guestItems = useSelector(selectGuestCartItems);

  const { data, isLoading } = useGetCartQuery(undefined, { skip: !isAuthenticated });
  const [updateCartQuantity] = useUpdateCartQuantityMutation();
  const [removeFromCart] = useRemoveFromCartMutation();

  const dbCart = data?.data;
  const items = isAuthenticated ? dbCart?.items || [] : guestItems;
  const notices = isAuthenticated ? dbCart?.notices || [] : [];

  const subtotalPaise = isAuthenticated
    ? dbCart?.summary?.subtotalPaise || 0
    : guestItems.reduce((sum, i) => sum + (i.unitPricePaise || 0) * i.quantity, 0);
  const discountPaise = isAuthenticated ? dbCart?.summary?.discountPaise || 0 : 0;
  const shippingFeePaise = isAuthenticated
    ? dbCart?.summary?.shippingFeePaise || 0
    : items.length === 0
      ? 0
      : subtotalPaise >= 199900
        ? 0
        : 9900;
  const grandTotalPaise = isAuthenticated
    ? dbCart?.summary?.grandTotalPaise || 0
    : Math.max(0, subtotalPaise - discountPaise) + shippingFeePaise;

  const handleQtyChange = async (sku, nextQty) => {
    if (nextQty < 1) return;
    if (!isAuthenticated) {
      dispatch(updateGuestItemQty({ variantSku: sku, quantity: nextQty }));
      return;
    }
    try {
      await updateCartQuantity({ sku, quantity: nextQty }).unwrap();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update quantity');
    }
  };

  const handleRemove = async (sku) => {
    if (!isAuthenticated) {
      dispatch(removeGuestItem(sku));
      toast.success('Removed from bag');
      return;
    }
    try {
      await removeFromCart(sku).unwrap();
      toast.success('Removed from bag');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to remove item');
    }
  };

  return (
    <div className="py-8 [overflow-wrap:anywhere] [&_p]:text-left">
      <SeoHead title="Shopping Bag — Tummala Group" noindex />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.shoppingBag }]} />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-espresso-900">{copy.yourShoppingBag}</h1>
          <p className="mt-1 text-sm text-espresso-700">{copy.allPricesAndStockAreVerified}</p>
        </div>
        <Link to="/shop" className="text-sm font-medium text-leather-600 hover:underline">
          {copy.continueShopping}
        </Link>
      </div>

      {notices.length > 0 && (
        <div className="mt-4 rounded-xl bg-rose-100/60 p-4 text-xs text-espresso-900">
          {notices.map((n, idx) => (
            <p key={idx}>• {n}</p>
          ))}
        </div>
      )}

      {isLoading ? (
        <p className="py-12 text-center text-sm text-espresso-700">{copy.loadingYourBag}</p>
      ) : items.length === 0 ? (
        <div className="py-14 [&_.card-pastel]:border-0">
          <EmptyState
            title={copy.yourShoppingBagIsEmpty}
            description={copy.discoverHandcraftedPastelLeatherBagsWallets}
            action={
              <Link to="/shop">
                <Button variant="editorial">{copy.continueShopping2}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const name = item.product?.name || item.productName || item.variantSku;
              const slug = item.product?.slug || item.productSlug || '';
              const sku = item.variantSku;
              return (
                <div key={sku} className="storefront-card flex flex-wrap items-center gap-3 p-3 sm:gap-4 sm:p-5">
                  <CartItemImage item={item} />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${slug}`}
                      className="break-words font-serif text-lg font-semibold text-espresso-900 hover:text-leather-600"
                    >
                      {name}
                    </Link>
                    <p className="mt-0.5 text-xs text-espresso-700">
                      {copy.sku} {sku}
                      {item.color ? ` • ${item.color}` : ''}
                      {item.size ? ` • Size ${item.size}` : ''}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-espresso-900">
                      {formatInr(item.unitPricePaise)} {copy.each}
                    </p>
                  </div>

                  <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:gap-4">
                    <div className="inline-flex items-center rounded-full bg-[#F7F4F0]">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(sku, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="p-2.5 text-espresso-800 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(sku, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-2.5 text-espresso-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="w-20 text-right text-sm font-semibold text-espresso-900">
                      {formatInr(item.unitPricePaise * item.quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemove(sku)}
                      aria-label={`Remove ${sku}`}
                      className="rounded-lg p-2 text-espresso-700 hover:bg-beige-100 hover:text-pastel-terracotta"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="storefront-card sticky top-24 space-y-5 p-4 sm:p-6">
              <h2 className="text-xl font-semibold text-espresso-900">{copy.orderSummary}</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-espresso-700">
                  <span>{copy.subtotal}</span>
                  <span>{formatInr(subtotalPaise)}</span>
                </div>
                {discountPaise > 0 && (
                  <div className="flex justify-between text-pastel-sage">
                    <span>{copy.couponDiscount}</span>
                    <span>-{formatInr(discountPaise)}</span>
                  </div>
                )}
                <div className="flex justify-between text-espresso-700">
                  <span>{copy.shipping}</span>
                  <span>
                    {shippingFeePaise === 0 ? (
                      <span className="font-medium text-emerald-800">{copy.free}</span>
                    ) : (
                      formatInr(shippingFeePaise)
                    )}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-base font-semibold text-espresso-900">
                  <span>{copy.total}</span>
                  <span>{formatInr(grandTotalPaise)}</span>
                </div>
              </div>

              <Link to={isAuthenticated ? '/checkout' : '/login'} className="block">
                <Button variant="editorial" size="lg" className="w-full">
                  <ShoppingBag className="h-4 w-4" />
                  {isAuthenticated ? copy.proceedToCheckout : copy.signInToCheckout}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
