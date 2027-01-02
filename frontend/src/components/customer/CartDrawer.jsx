import CartItemImage from './CartItemImage.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Drawer from '../common/Drawer.jsx';
import Button from '../common/Button.jsx';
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

export default function CartDrawer({ open, onClose }) {
  const copy = useStoreCopy('CartDrawer');

  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const guestItems = useSelector(selectGuestCartItems);
  const { data } = useGetCartQuery(undefined, { skip: !isAuthenticated });
  const [updateCartQuantity] = useUpdateCartQuantityMutation();
  const [removeFromCart] = useRemoveFromCartMutation();

  const items = isAuthenticated ? data?.data?.items || [] : guestItems;
  const subtotalPaise = isAuthenticated
    ? data?.data?.summary?.subtotalPaise || 0
    : guestItems.reduce((sum, i) => sum + (i.unitPricePaise || 0) * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleQtyChange = async (sku, nextQty) => {
    if (nextQty < 1) {
      await handleRemove(sku);
      return;
    }
    if (!isAuthenticated) {
      dispatch(updateGuestItemQty({ variantSku: sku, quantity: nextQty }));
      return;
    }
    try {
      await updateCartQuantity({ sku, quantity: nextQty }).unwrap();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update quantity', { id: 'cart-qty-error' });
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
    } catch {
      toast.error('Unable to remove item');
    }
  };

  return (
    <Drawer
      borderless
      open={open}
      onClose={onClose}
      title={`Your Shopping Bag (${count})`}
      footer={
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-espresso-700">{copy.subtotal}</span>
            <span className="font-semibold text-espresso-900">{formatInr(subtotalPaise)}</span>
          </div>
          <Link to="/cart" onClick={onClose} className="block">
            <Button className="w-full" variant="editorial">
              {copy.viewBagCheckout}
            </Button>
          </Link>
        </div>
      }
    >
      {items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-beige-100 text-leather-600">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-serif text-lg font-semibold text-espresso-900">
            {copy.yourBagIsEmpty}
          </h3>
          <p className="mt-1 max-w-xs text-xs text-espresso-700">
            {copy.exploreOurHandcraftedPastelLeatherBags}
          </p>
          <Link to="/shop" onClick={onClose} className="mt-5">
            <Button variant="ghost" size="sm" className="bg-stone-100">
              {copy.browseCollection}
            </Button>
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.variantSku} className="storefront-card flex items-start justify-between gap-2 p-3 [overflow-wrap:anywhere]">
              <CartItemImage item={item} compact onClose={onClose} />
              <div className="min-w-0 flex-1">
                <Link
                  to={`/product/${item.product?.slug || item.productSlug || ''}`}
                  onClick={onClose}
                  className="block truncate font-serif text-base font-semibold text-espresso-900 hover:text-leather-600"
                >
                  {item.product?.name || item.productName || item.variantSku}
                </Link>
                <p className="mt-0.5 text-xs text-espresso-700">
                  {copy.sku} {item.variantSku}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-full bg-[#F7F4F0]">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.variantSku, item.quantity - 1)}
                      aria-label={`Decrease ${item.variantSku} quantity`}
                      className="px-2 py-1 text-espresso-800 transition-colors hover:text-leather-600"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[20px] text-center text-xs font-semibold text-espresso-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.variantSku, item.quantity + 1)}
                      aria-label={`Increase ${item.variantSku} quantity`}
                      className="px-2 py-1 text-espresso-800 transition-colors hover:text-leather-600"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-espresso-900">
                    {formatInr((item.unitPricePaise || 0) * item.quantity)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(item.variantSku)}
                aria-label={`Remove ${item.variantSku}`}
                className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100 hover:text-pastel-terracotta"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
