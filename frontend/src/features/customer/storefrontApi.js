import { baseApi } from '../../app/baseApi.js';

export const storefrontApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHomepageData: builder.query({
      query: () => '/storefront/home',
      providesTags: ['Storefront'],
    }),
    getPublicCms: builder.query({
      query: () => '/storefront/cms',
      providesTags: ['Storefront'],
    }),
    sendContactMessage: builder.mutation({
      query: (body) => ({ url: '/storefront/contact', method: 'POST', body }),
    }),
    subscribeNewsletter: builder.mutation({
      query: (body) => ({
        url: '/storefront/newsletter',
        method: 'POST',
        body,
      }),
    }),
    getAdminBanners: builder.query({
      query: (placement) =>
        placement ? `/admin/banners?placement=${encodeURIComponent(placement)}` : '/admin/banners',
      providesTags: ['Banner'],
    }),
    createBanner: builder.mutation({
      query: (body) => ({
        url: '/admin/banners',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Banner', 'Storefront'],
    }),
    updateBanner: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/banners/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Banner', 'Storefront'],
    }),
    toggleBannerStatus: builder.mutation({
      query: (id) => ({
        url: `/admin/banners/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Banner', 'Storefront'],
    }),
    deleteBanner: builder.mutation({
      query: (id) => ({
        url: `/admin/banners/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Banner', 'Storefront'],
    }),
    submitPrivacyRequest: builder.mutation({
      query: (body) => ({
        url: '/privacy/requests',
        method: 'POST',
        body,
      }),
    }),
    getMyPrivacyRequests: builder.query({
      query: () => '/privacy/requests/me',
    }),
    updateMyConsent: builder.mutation({
      query: (body) => ({
        url: '/privacy/consent',
        method: 'PATCH',
        body,
      }),
    }),
  }),
});

export const {
  useGetHomepageDataQuery,
  useGetPublicCmsQuery,
  useSendContactMessageMutation,
  useSubscribeNewsletterMutation,
  useGetAdminBannersQuery,
  useCreateBannerMutation,
  useUpdateBannerMutation,
  useToggleBannerStatusMutation,
  useDeleteBannerMutation,
  useSubmitPrivacyRequestMutation,
  useGetMyPrivacyRequestsQuery,
  useUpdateMyConsentMutation,
} = storefrontApi;
