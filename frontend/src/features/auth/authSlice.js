import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: null,
  accessToken: null,
  csrfToken: null,
  isInitialized: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, accessToken, csrfToken } = action.payload || {};
      if (user !== undefined) state.user = user;
      if (accessToken !== undefined) state.accessToken = accessToken;
      if (csrfToken !== undefined) state.csrfToken = csrfToken;
      state.isInitialized = true;
    },
    clearCredentials: (state) => {
      state.user = null;
      state.accessToken = null;
      state.csrfToken = null;
      state.isInitialized = true;
    },
    setInitialized: (state) => {
      state.isInitialized = true;
    },
  },
});

export const { setCredentials, clearCredentials, setInitialized } = authSlice.actions;

export const selectCurrentUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectIsAuthenticated = (state) => Boolean(state.auth.user && state.auth.accessToken);
export const selectIsAdmin = (state) =>
  [
    'admin',
    'superadmin',
    'order_manager',
    'product_manager',
    'inventory_manager',
    'finance_manager',
    'support_manager',
  ].includes(state.auth.user?.role);
export const selectAuthInitialized = (state) => state.auth.isInitialized;

export default authSlice.reducer;
