import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from './baseApi.js';
import authReducer from '../features/auth/authSlice.js';
import guestCartReducer from '../features/customer/guestCartSlice.js';

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    auth: authReducer,
    guestCart: guestCartReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});
