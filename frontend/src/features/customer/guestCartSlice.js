import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'tg_guest_cart';

function loadGuestCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

const guestCartSlice = createSlice({
  name: 'guestCart',
  initialState: {
    items: loadGuestCart(),
  },
  reducers: {
    addGuestItem: (state, action) => {
      const {
        productId,
        variantSku,
        quantity = 1,
        productName,
        productSlug,
        imageUrl,
        unitPricePaise,
      } = action.payload;
      const sku = String(variantSku).toUpperCase();
      const existing = state.items.find((i) => i.variantSku === sku);
      if (existing) {
        existing.quantity += quantity;
        if (imageUrl) existing.imageUrl = imageUrl;
        if (unitPricePaise !== undefined) existing.unitPricePaise = unitPricePaise;
      } else {
        state.items.push({
          productId,
          variantSku: sku,
          quantity,
          productName,
          productSlug,
          imageUrl,
          unitPricePaise: unitPricePaise || 0,
        });
      }
      saveGuestCart(state.items);
    },
    updateGuestItemQty: (state, action) => {
      const { variantSku, quantity } = action.payload;
      const item = state.items.find((i) => i.variantSku === variantSku);
      if (item && quantity >= 1) {
        item.quantity = quantity;
        saveGuestCart(state.items);
      }
    },
    removeGuestItem: (state, action) => {
      const sku = action.payload;
      state.items = state.items.filter((i) => i.variantSku !== sku);
      saveGuestCart(state.items);
    },
    clearGuestCart: (state) => {
      state.items = [];
      saveGuestCart([]);
    },
  },
});

export const { addGuestItem, updateGuestItemQty, removeGuestItem, clearGuestCart } =
  guestCartSlice.actions;

export const selectGuestCartItems = (state) => state.guestCart.items;
export const selectGuestCartCount = (state) =>
  state.guestCart.items.reduce((sum, i) => sum + i.quantity, 0);

export default guestCartSlice.reducer;
