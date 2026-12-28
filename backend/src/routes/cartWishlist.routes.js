import { Router } from 'express';
import {
  addCartItem,
  applyCartCoupon,
  getCart,
  getWishlist,
  mergeGuestCart,
  moveWishlistToCart,
  removeCartCoupon,
  removeCartItem,
  removeWishlistItem,
  toggleWishlistItem,
  updateCartItemQuantity,
} from '../controllers/cartWishlist.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

export const cartRouter = Router();
cartRouter.get('/', optionalAuthenticate, getCart);
cartRouter.post('/items', optionalAuthenticate, addCartItem);
cartRouter.patch('/items/:sku', optionalAuthenticate, updateCartItemQuantity);
cartRouter.delete('/items/:sku', optionalAuthenticate, removeCartItem);
cartRouter.post('/merge', authenticate, mergeGuestCart);
cartRouter.post('/coupon', optionalAuthenticate, applyCartCoupon);
cartRouter.delete('/coupon', optionalAuthenticate, removeCartCoupon);

export const wishlistRouter = Router();
wishlistRouter.use(authenticate);
wishlistRouter.get('/', getWishlist);
wishlistRouter.post('/toggle', toggleWishlistItem);
wishlistRouter.delete('/:productId', removeWishlistItem);
wishlistRouter.post('/:productId/move-to-cart', moveWishlistToCart);
