import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { selectIsAuthenticated } from '../auth/authSlice.js';
import { useAddToCartMutation } from './catalogApi.js';
import { addGuestItem, selectGuestCartItems } from './guestCartSlice.js';
import { trackAddToCart } from '../../utils/analytics.js';

export function availableUnits(variant) {
  if (!variant?.sku || variant.isActive === false) return 0;
  return Math.max(0, (variant.stock ?? 0) - (variant.reservedStock ?? 0));
}

export function useAddProduct() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const signedIn = useSelector(selectIsAuthenticated);
  const guestItems = useSelector(selectGuestCartItems);
  const [addToCart, { isLoading, originalArgs }] = useAddToCartMutation();

  async function buyNow(product, variant, quantity = 1) {
    if (isLoading) return false;
    const stock = availableUnits(variant);
    if (!stock || quantity > stock) {
      toast.error('Not enough stock for this selection');
      return false;
    }
    const imageUrl =
      variant.images?.[0]?.url ||
      product.images?.[0]?.url ||
      product.image?.url ||
      product.imageUrl;
    const line = { productId: product._id, variantSku: variant.sku, quantity };
    if (signedIn) {
      try {
        await addToCart(line).unwrap();
      } catch (err) {
        toast.error(err?.data?.message || 'Unable to add item to bag');
        return false;
      }
    } else {
      const existing = guestItems.find((item) => item.variantSku === variant.sku.toUpperCase());
      if ((existing?.quantity || 0) + quantity > stock) {
        toast.error('Your bag already contains the available stock');
        return false;
      }
      dispatch(
        addGuestItem({
          ...line,
          productName: product.name,
          imageUrl,
          productSlug: product.slug,
          unitPricePaise: variant.sellingPricePaise,
        })
      );
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tg:cart-added', {
          detail: { imageUrl, productName: product.name },
        })
      );
    }
    toast.success(`Added ${product.name} to your bag`);
    trackAddToCart(product, variant, quantity);
    navigate('/cart');
    return true;
  }

  return { buyNow, isLoading, pendingId: isLoading ? originalArgs?.productId : null };
}
