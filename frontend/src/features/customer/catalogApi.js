import { baseApi } from '../../app/baseApi.js';
import { clearGuestCart } from './guestCartSlice.js';

export const catalogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query({
      query: () => '/catalog/categories',
      providesTags: ['Category'],
    }),
    getProducts: builder.query({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
          if (val !== undefined && val !== null && val !== '') {
            searchParams.set(key, String(val));
          }
        });
        const qs = searchParams.toString();
        return qs ? `/catalog/products?${qs}` : '/catalog/products';
      },
      providesTags: ['Product'],
    }),
    getProductBySlug: builder.query({
      query: (slug) => `/catalog/products/${encodeURIComponent(slug)}`,
      providesTags: (_result, _err, slug) => [{ type: 'Product', id: slug }],
    }),
    checkPincode: builder.query({
      query: (pincode) => `/catalog/pincode/${encodeURIComponent(pincode)}`,
    }),
    getWishlist: builder.query({
      query: () => '/wishlist',
      providesTags: ['Product'],
    }),
    toggleWishlist: builder.mutation({
      query: (body) => ({
        url: '/wishlist/toggle',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Product'],
    }),
    removeWishlistItem: builder.mutation({
      query: (productId) => ({
        url: `/wishlist/${encodeURIComponent(productId)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),
    moveWishlistToCart: builder.mutation({
      query: ({ productId, variantSku }) => ({
        url: `/wishlist/${encodeURIComponent(productId)}/move-to-cart`,
        method: 'POST',
        body: { variantSku },
      }),
      invalidatesTags: ['Product', 'Cart'],
    }),
    getCart: builder.query({
      query: () => '/cart',
      providesTags: ['Cart'],
    }),
    addToCart: builder.mutation({
      query: (body) => ({
        url: '/cart/items',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Cart'],
    }),
    updateCartQuantity: builder.mutation({
      query: ({ sku, variantSku, quantity }) => ({
        url: `/cart/items/${encodeURIComponent(sku ?? variantSku)}`,
        method: 'PATCH',
        body: { quantity },
      }),
      invalidatesTags: ['Cart'],
    }),
    removeFromCart: builder.mutation({
      query: (sku) => ({
        url: `/cart/items/${encodeURIComponent(sku)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Cart'],
    }),
    mergeGuestCart: builder.mutation({
      query: (items) => ({
        url: '/cart/merge',
        method: 'POST',
        body: { items },
      }),
      invalidatesTags: ['Cart'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(clearGuestCart());
        } catch {
          // Keep guest cart if merge fails
        }
      },
    }),
    applyCartCoupon: builder.mutation({
      query: (code) => ({
        url: '/cart/coupon',
        method: 'POST',
        body: { code },
      }),
      invalidatesTags: ['Cart'],
    }),
    removeCartCoupon: builder.mutation({
      query: () => ({
        url: '/cart/coupon',
        method: 'DELETE',
      }),
      invalidatesTags: ['Cart'],
    }),
    getPublicCoupons: builder.query({
      query: () => '/storefront/coupons',
      providesTags: ['Coupon'],
    }),
    getAdminCoupons: builder.query({
      query: () => '/admin/coupons',
      providesTags: ['Coupon'],
    }),
    createCoupon: builder.mutation({
      query: (body) => ({
        url: '/admin/coupons',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Coupon'],
    }),
    updateCoupon: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/coupons/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Coupon'],
    }),
    toggleCouponStatus: builder.mutation({
      query: (id) => ({
        url: `/admin/coupons/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Coupon'],
    }),
    deleteCoupon: builder.mutation({
      query: (id) => ({
        url: `/admin/coupons/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Coupon'],
    }),
    submitProductReview: builder.mutation({
      query: (body) => ({
        url: '/reviews',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Review', 'Product'],
    }),
    getMyReviews: builder.query({
      query: () => '/reviews/my',
      providesTags: ['Review'],
    }),
    getSizeCharts: builder.query({
      query: () => '/catalog/size-charts',
      providesTags: ['Product'],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetSizeChartsQuery,
  useGetProductsQuery,
  useGetProductBySlugQuery,
  useLazyCheckPincodeQuery,
  useGetWishlistQuery,
  useToggleWishlistMutation,
  useRemoveWishlistItemMutation,
  useMoveWishlistToCartMutation,
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartQuantityMutation,
  useRemoveFromCartMutation,
  useMergeGuestCartMutation,
  useApplyCartCouponMutation,
  useRemoveCartCouponMutation,
  useGetPublicCouponsQuery,
  useGetAdminCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useToggleCouponStatusMutation,
  useDeleteCouponMutation,
  useSubmitProductReviewMutation,
  useGetMyReviewsQuery,
} = catalogApi;
