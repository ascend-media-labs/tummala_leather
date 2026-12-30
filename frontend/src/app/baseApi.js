import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { clearCredentials, setCredentials } from '../features/auth/authSlice.js';

const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const state = getState();
    const token = state.auth?.accessToken;
    const csrfToken = state.auth?.csrfToken || readCookie('tg_csrf_token');

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  const url = typeof args === 'string' ? args : args?.url;
  const skipRefresh =
    url?.includes('/auth/login') ||
    url?.includes('/auth/admin/login') ||
    url?.includes('/auth/register') ||
    url?.includes('/auth/refresh');

  if (result.error?.status === 401 && !skipRefresh) {
    const refreshResult = await rawBaseQuery(
      { url: '/auth/refresh', method: 'POST' },
      api,
      extraOptions
    );

    if (refreshResult.data?.data?.accessToken) {
      api.dispatch(setCredentials(refreshResult.data.data));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(clearCredentials());
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Auth',
    'Sessions',
    'Product',
    'Category',
    'SizeChart',
    'Cart',
    'Order',
    'Return',
    'Coupon',
    'Review',
    'Analytics',
    'Storefront',
    'AdminSettings',
    'Banner',
  ],
  endpoints: (builder) => ({
    getHealth: builder.query({
      query: () => '/health',
    }),
    getReady: builder.query({
      query: () => '/ready',
    }),
  }),
});

export const { useGetHealthQuery, useGetReadyQuery } = baseApi;
