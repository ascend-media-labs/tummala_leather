import { baseApi } from '../../app/baseApi.js';

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadShowroomImage: builder.mutation({
      query: (file) => ({
        url: '/admin/showroom-images',
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      }),
      transformResponse: ({ data }) => {
        const base = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
        return base + '/storefront/showroom-images/' + data.id;
      },
    }),
    getAdminOverview: builder.query({
      query: ({ from = '', to = '' } = {}) => {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        const qs = params.toString();
        return qs ? `/admin/analytics/overview?${qs}` : '/admin/analytics/overview';
      },
      providesTags: ['Analytics', 'Order', 'Product'],
    }),
    getAdminSalesReports: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            params.set(k, String(v).trim());
          }
        });
        const qs = params.toString();
        return qs ? `/admin/reports?${qs}` : '/admin/reports';
      },
      providesTags: ['Analytics', 'Order', 'Product', 'Return'],
    }),
    getAdminProducts: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            params.set(k, String(v).trim());
          }
        });
        if (!params.has('page')) params.set('page', '1');
        return `/admin/products?${params.toString()}`;
      },
      providesTags: ['Product'],
    }),
    createAdminProduct: builder.mutation({
      query: (body) => ({ url: '/admin/products', method: 'POST', body }),
      invalidatesTags: ['Product', 'Analytics', 'Storefront', 'Cart'],
    }),
    updateAdminProduct: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/products/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Product', 'Analytics', 'Storefront', 'Cart'],
    }),
    deleteAdminProduct: builder.mutation({
      query: (id) => ({ url: `/admin/products/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Product', 'Analytics'],
    }),
    duplicateAdminProduct: builder.mutation({
      query: (id) => ({ url: `/admin/products/${id}/duplicate`, method: 'POST' }),
      invalidatesTags: ['Product', 'Analytics'],
    }),
    bulkUpdateAdminProducts: builder.mutation({
      query: (body) => ({ url: '/admin/products/bulk-update', method: 'POST', body }),
      invalidatesTags: ['Product', 'Analytics', 'Storefront', 'Cart'],
    }),
    bulkImportAdminProducts: builder.mutation({
      query: (body) => ({ url: '/admin/products/bulk-import', method: 'POST', body }),
      invalidatesTags: ['Product', 'Analytics', 'Storefront'],
    }),
    getAdminCategories: builder.query({
      query: () => '/admin/categories',
      providesTags: ['Category'],
    }),
    createAdminCategory: builder.mutation({
      query: (body) => ({ url: '/admin/categories', method: 'POST', body }),
      invalidatesTags: ['Category', 'Storefront'],
    }),
    updateAdminCategory: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/categories/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Category', 'Storefront'],
    }),
    deleteAdminCategory: builder.mutation({
      query: (arg) => {
        const id = typeof arg === 'string' ? arg : arg.id;
        const reassignTo = typeof arg === 'object' ? arg.reassignTo : '';
        return {
          url: reassignTo
            ? `/admin/categories/${id}?reassignTo=${encodeURIComponent(reassignTo)}`
            : `/admin/categories/${id}`,
          method: 'DELETE',
        };
      },
      invalidatesTags: ['Category', 'Storefront', 'Product'],
    }),
    reorderAdminCategories: builder.mutation({
      query: (order) => ({ url: '/admin/categories/reorder', method: 'POST', body: { order } }),
      invalidatesTags: ['Category', 'Storefront'],
    }),
    getAdminSizeCharts: builder.query({
      query: () => '/admin/size-charts',
      providesTags: ['SizeChart'],
    }),
    createAdminSizeChart: builder.mutation({
      query: (body) => ({ url: '/admin/size-charts', method: 'POST', body }),
      invalidatesTags: ['SizeChart'],
    }),
    updateAdminSizeChart: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/size-charts/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['SizeChart'],
    }),
    deleteAdminSizeChart: builder.mutation({
      query: (id) => ({ url: `/admin/size-charts/${id}`, method: 'DELETE' }),
      invalidatesTags: ['SizeChart'],
    }),
    getAdminInventory: builder.query({
      query: (arg) => {
        if (!arg) return '/admin/inventory';
        if (typeof arg === 'boolean') return arg ? '/admin/inventory?stock=low' : '/admin/inventory';
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            params.set(k, String(v).trim());
          }
        });
        const qs = params.toString();
        return qs ? `/admin/inventory?${qs}` : '/admin/inventory';
      },
      providesTags: ['Product'],
    }),
    getAdminInventoryMovements: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            params.set(k, String(v).trim());
          }
        });
        const qs = params.toString();
        return qs ? `/admin/inventory/movements?${qs}` : '/admin/inventory/movements';
      },
      providesTags: ['Product'],
    }),
    adjustInventory: builder.mutation({
      query: (body) => ({ url: '/admin/inventory/adjust', method: 'POST', body }),
      invalidatesTags: ['Product', 'Analytics'],
    }),
    bulkAdjustInventory: builder.mutation({
      query: (body) => ({ url: '/admin/inventory/bulk-adjust', method: 'POST', body }),
      invalidatesTags: ['Product', 'Analytics'],
    }),
    getAdminCustomers: builder.query({
      query: ({ q = '', status = '', segment = '', page = 1, limit = 20 } = {}) => {
        const params = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (q) params.set('q', q);
        if (status) params.set('status', status);
        if (segment) params.set('segment', segment);
        return `/admin/customers?${params.toString()}`;
      },
      providesTags: ['Customer'],
    }),
    getAdminCustomerDetail: builder.query({
      query: (id) => `/admin/customers/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Customer', id }],
    }),
    updateAdminCustomerStatus: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/customers/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => ['Customer', { type: 'Customer', id }],
    }),
    addAdminCustomerNote: builder.mutation({
      query: ({ id, note }) => ({
        url: `/admin/customers/${id}/notes`,
        method: 'POST',
        body: { note },
      }),
      invalidatesTags: (_r, _e, { id }) => ['Customer', { type: 'Customer', id }],
    }),
    getAdminReturns: builder.query({
      query: () => '/admin/returns',
      providesTags: ['Return'],
    }),
    updateAdminReturnStatus: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/returns/${id}/status`, method: 'PATCH', body }),
      invalidatesTags: ['Return', 'Order'],
    }),
    getAdminRefunds: builder.query({
      query: (processed) => processed ? '/admin/refunds?status=processed' : '/admin/refunds',
      providesTags: ['Return', 'Order'],
    }),
    createAdminRefund: builder.mutation({
      query: (body) => ({ url: '/admin/refunds', method: 'POST', body }),
      invalidatesTags: ['Return', 'Order', 'Analytics'],
    }),
    reconcileAdminRefunds: builder.mutation({
      query: () => ({ url: '/admin/refunds/reconcile', method: 'POST' }),
      invalidatesTags: ['Return', 'Order'],
    }),
    getAdminReviews: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            params.set(k, String(v).trim());
          }
        });
        const qs = params.toString();
        return qs ? `/admin/reviews?${qs}` : '/admin/reviews';
      },
      providesTags: ['Review'],
    }),
    moderateAdminReview: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/reviews/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Review', 'Product'],
    }),
    deleteAdminReview: builder.mutation({
      query: (id) => ({ url: `/admin/reviews/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Review', 'Product'],
    }),
    getAdminSettings: builder.query({
      query: () => '/admin/settings',
      providesTags: ['AdminSettings'],
    }),
    updateAdminSettings: builder.mutation({
      query: (body) => ({ url: '/admin/settings', method: 'PATCH', body }),
      invalidatesTags: ['Storefront', 'AdminSettings'],
    }),
    getAdminNewsletter: builder.query({
      query: () => '/admin/newsletter',
    }),
    getAdminPrivacyRequests: builder.query({
      query: () => '/admin/privacy-requests',
    }),
    updateAdminPrivacyRequest: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/privacy-requests/${id}`,
        method: 'PATCH',
        body,
      }),
    }),
    createAssistedSocialOrder: builder.mutation({
      query: (body) => ({ url: '/admin/orders/assisted', method: 'POST', body }),
      invalidatesTags: ['Order', 'Product', 'Analytics'],
    }),
    getAdminAuditLogs: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        if (arg && typeof arg === 'object') {
          Object.entries(arg).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim() !== '') {
              params.set(k, String(v).trim());
            }
          });
        }
        const qs = params.toString();
        return qs ? `/admin/audit-logs?${qs}` : '/admin/audit-logs';
      },
      providesTags: ['AuditLog'],
    }),
    getRolePermissions: builder.query({
      query: () => '/admin/roles/permissions',
      providesTags: ['AdminSettings'],
    }),
    updateRolePermissions: builder.mutation({
      query: (rolePermissions) => ({
        url: '/admin/roles/permissions',
        method: 'PATCH',
        body: { rolePermissions },
      }),
      invalidatesTags: ['AdminSettings', 'AuditLog'],
    }),
    getAdminStaff: builder.query({
      query: () => '/admin/staff',
      providesTags: ['Staff'],
    }),
    createAdminStaff: builder.mutation({
      query: (body) => ({ url: '/admin/staff', method: 'POST', body }),
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    updateAdminStaffRole: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/staff/${id}/role`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Staff', 'AuditLog'],
    }),
    getAdminNotifications: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        if (arg && typeof arg === 'object') {
          Object.entries(arg).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim() !== '') {
              params.set(k, String(v).trim());
            }
          });
        }
        const qs = params.toString();
        return qs ? `/admin/notifications?${qs}` : '/admin/notifications';
      },
      providesTags: ['Notification'],
    }),
    markAdminNotificationRead: builder.mutation({
      query: ({ id, isRead = true }) => ({
        url: `/admin/notifications/${id}/read`,
        method: 'PATCH',
        body: { isRead },
      }),
      invalidatesTags: ['Notification'],
    }),
    markAdminNotificationsRead: builder.mutation({
      query: () => ({ url: '/admin/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    getDeliveryCharges: builder.query({
      query: () => '/admin/delivery-charges',
      providesTags: ['Settings'],
    }),
    createDeliveryCharge: builder.mutation({
      query: (body) => ({ url: '/admin/delivery-charges', method: 'POST', body }),
      invalidatesTags: ['Settings'],
    }),
    updateDeliveryCharge: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/delivery-charges/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Settings'],
    }),
    deleteDeliveryCharge: builder.mutation({
      query: (id) => ({ url: `/admin/delivery-charges/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Settings'],
    }),
  }),
});

export const {
  useUploadShowroomImageMutation,
  useGetAdminOverviewQuery,
  useGetAdminSalesReportsQuery,
  useGetAdminProductsQuery,
  useCreateAdminProductMutation,
  useUpdateAdminProductMutation,
  useDeleteAdminProductMutation,
  useDuplicateAdminProductMutation,
  useBulkUpdateAdminProductsMutation,
  useBulkImportAdminProductsMutation,
  useGetAdminCategoriesQuery,
  useCreateAdminCategoryMutation,
  useUpdateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useReorderAdminCategoriesMutation,
  useGetAdminSizeChartsQuery,
  useCreateAdminSizeChartMutation,
  useUpdateAdminSizeChartMutation,
  useDeleteAdminSizeChartMutation,
  useGetAdminInventoryQuery,
  useGetAdminInventoryMovementsQuery,
  useAdjustInventoryMutation,
  useBulkAdjustInventoryMutation,
  useGetAdminCustomersQuery,
  useGetAdminCustomerDetailQuery,
  useUpdateAdminCustomerStatusMutation,
  useAddAdminCustomerNoteMutation,
  useGetAdminReturnsQuery,
  useUpdateAdminReturnStatusMutation,
  useGetAdminRefundsQuery,
  useCreateAdminRefundMutation,
  useReconcileAdminRefundsMutation,
  useGetAdminReviewsQuery,
  useModerateAdminReviewMutation,
  useDeleteAdminReviewMutation,
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
  useGetAdminNewsletterQuery,
  useGetAdminPrivacyRequestsQuery,
  useUpdateAdminPrivacyRequestMutation,
  useCreateAssistedSocialOrderMutation,
  useGetAdminAuditLogsQuery,
  useGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
  useGetAdminStaffQuery,
  useCreateAdminStaffMutation,
  useUpdateAdminStaffRoleMutation,
  useGetAdminNotificationsQuery,
  useMarkAdminNotificationReadMutation,
  useMarkAdminNotificationsReadMutation,
  useGetDeliveryChargesQuery,
  useCreateDeliveryChargeMutation,
  useUpdateDeliveryChargeMutation,
  useDeleteDeliveryChargeMutation,
} = adminApi;
