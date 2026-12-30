import CartItemImage from './CartItemImage.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Drawer from '../common/Drawer.jsx';
import Button from '../common/Button.jsx';
import { selectIsAuthenticated } from '../../features/auth/authSlice.js';
import { removeGuestItem, selectGuestCartItems } from '../../features/customer/guestCartSlice.js';
import { useGetCartQuery, useRemoveFromCartMutation } from '../../features/customer/catalogApi.js';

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
  const [removeFromCart] = useRemoveFromCartMutation();

  const items = isAuthenticated ? data?.data?.items || [] : guestItems;
  const subtotalPaise = isAuthenticated
    ? data?.data?.summary?.subtotalPaise || 0
    : guestItems.reduce((sum, i) => sum + (i.unitPricePaise || 0) * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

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
            <Button variant="secondary" size="sm">
              {copy.browseCollection}
            </Button>
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-beige-200">
          {items.map((item) => (
            <li key={item.variantSku} className="flex items-start justify-between gap-3 py-4">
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
                  {copy.sku} {item.variantSku} {copy.qty} {item.quantity}
                </p>
                <p className="mt-1 text-xs font-semibold text-espresso-900">
                  {formatInr((item.unitPricePaise || 0) * item.quantity)}
                </p>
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
