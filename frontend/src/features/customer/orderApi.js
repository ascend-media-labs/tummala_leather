import { baseApi } from '../../app/baseApi.js';

export const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAddresses: builder.query({
      query: () => '/addresses',
      providesTags: ['Auth'],
    }),
    createAddress: builder.mutation({
      query: (body) => ({
        url: '/addresses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth'],
    }),
    deleteAddress: builder.mutation({
      query: (id) => ({
        url: `/addresses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Auth'],
    }),
    setDefaultAddress: builder.mutation({
      query: (id) => ({
        url: `/addresses/${id}/default`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Auth'],
    }),
    getCheckoutQuote: builder.mutation({
      query: (body) => ({
        url: '/orders/quote',
        method: 'POST',
        body,
      }),
    }),
    placeOrder: builder.mutation({
      query: (body) => ({
        url: '/orders/checkout',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Cart', 'Order', 'Product'],
    }),
    initiatePayment: builder.mutation({
      query: ({ orderId, method }) => ({
        url: `/orders/${orderId}/initiate-payment`,
        method: 'POST',
        body: { method },
      }),
    }),
    verifyPayment: builder.mutation({
      query: ({ orderId, ...body }) => ({
        url: `/orders/${orderId}/verify-payment`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Order'],
    }),
    getMyOrders: builder.query({
      query: () => '/orders',
      providesTags: ['Order'],
    }),
    getOrderById: builder.query({
      query: (id) => `/orders/${id}`,
      providesTags: (_res, _err, id) => [{ type: 'Order', id }],
    }),
    cancelOrder: builder.mutation({
      query: (id) => ({
        url: `/orders/${id}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: ['Order', 'Product'],
    }),
    trackOrderPublic: builder.query({
      query: ({ orderNumber, phone }) =>
        `/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
    }),
    getAdminOrders: builder.query({
      query: (arg) => {
        if (!arg) return '/admin/orders';
        if (typeof arg === 'string') return `/admin/orders?status=${encodeURIComponent(arg)}`;
        const qs = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            qs.set(k, String(v).trim());
          }
        });
        const str = qs.toString();
        return str ? `/admin/orders?${str}` : '/admin/orders';
      },
      providesTags: ['Order'],
    }),
    updateAdminOrderStatus: builder.mutation({
      query: ({ id, status, note, notifyCustomer }) => ({
        url: `/admin/orders/${id}/status`,
        method: 'PATCH',
        body: { status, note, notifyCustomer },
      }),
      invalidatesTags: ['Order'],
    }),
    updateAdminOrderTracking: builder.mutation({
      query: ({ id, courierName, awbCode, trackingUrl }) => ({
        url: `/admin/orders/${id}/tracking`,
        method: 'PATCH',
        body: { courierName, awbCode, trackingUrl },
      }),
      invalidatesTags: ['Order'],
    }),
    addAdminOrderNote: builder.mutation({
      query: ({ id, note }) => ({
        url: `/admin/orders/${id}/notes`,
        method: 'POST',
        body: { note },
      }),
      invalidatesTags: ['Order'],
    }),
    sendAdminOrderNotification: builder.mutation({
      query: ({ id, status, message }) => ({
        url: `/admin/orders/${id}/notify`,
        method: 'POST',
        body: { status, message },
      }),
      invalidatesTags: ['Order'],
    }),
    bulkUpdateAdminOrderStatus: builder.mutation({
      query: ({ orderIds, status, note, notifyCustomer }) => ({
        url: '/admin/orders/bulk-status',
        method: 'POST',
        body: { orderIds, status, note, notifyCustomer },
      }),
      invalidatesTags: ['Order'],
    }),
    getAdminPayments: builder.query({
      query: (arg = {}) => {
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v).trim() !== '') {
            params.set(k, String(v).trim());
          }
        });
        const qs = params.toString();
        return qs ? `/admin/payments?${qs}` : '/admin/payments';
      },
      providesTags: ['Order'],
    }),
    reconcilePayments: builder.mutation({
      query: () => ({
        url: '/admin/payments/reconcile',
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
    getAdminShipments: builder.query({
      query: (status = '') =>
        status ? `/admin/shipments?status=${encodeURIComponent(status)}` : '/admin/shipments',
      providesTags: ['Order'],
    }),
    createOrderShipment: builder.mutation({
      query: (orderId) => ({
        url: `/admin/shipments/orders/${orderId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
    assignShipmentAwb: builder.mutation({
      query: (shipmentId) => ({
        url: `/admin/shipments/${shipmentId}/awb`,
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
    generateShipmentLabel: builder.mutation({
      query: (shipmentId) => ({
        url: `/admin/shipments/${shipmentId}/label`,
        method: 'POST',
      }),
    }),
    scheduleShipmentPickup: builder.mutation({
      query: (shipmentId) => ({
        url: `/admin/shipments/${shipmentId}/pickup`,
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
    cancelShipment: builder.mutation({
      query: (shipmentId) => ({
        url: `/admin/shipments/${shipmentId}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
    reconcileShipments: builder.mutation({
      query: () => ({
        url: '/admin/shipments/reconcile',
        method: 'POST',
      }),
      invalidatesTags: ['Order'],
    }),
    getMyNotifications: builder.query({
      query: () => '/notifications',
      providesTags: ['Auth'],
    }),
    markNotificationRead: builder.mutation({
      query: (id) => ({
        url: `/notifications/${id}/read`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Auth'],
    }),
    markAllNotificationsRead: builder.mutation({
      query: () => ({
        url: '/notifications/read-all',
        method: 'PATCH',
      }),
      invalidatesTags: ['Auth'],
    }),
    getMyReturns: builder.query({
      query: () => '/returns',
      providesTags: ['Return', 'Order'],
    }),
    createReturnRequest: builder.mutation({
      query: (body) => ({
        url: '/returns',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Return', 'Order'],
    }),
  }),
});

export const {
  useGetAddressesQuery,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
  useGetCheckoutQuoteMutation,
  usePlaceOrderMutation,
  useInitiatePaymentMutation,
  useVerifyPaymentMutation,
  useGetMyOrdersQuery,
  useGetOrderByIdQuery,
  useCancelOrderMutation,
  useLazyTrackOrderPublicQuery,
  useGetAdminOrdersQuery,
  useUpdateAdminOrderStatusMutation,
  useUpdateAdminOrderTrackingMutation,
  useAddAdminOrderNoteMutation,
  useSendAdminOrderNotificationMutation,
  useBulkUpdateAdminOrderStatusMutation,
  useGetAdminPaymentsQuery,
  useReconcilePaymentsMutation,
  useGetAdminShipmentsQuery,
  useCreateOrderShipmentMutation,
  useAssignShipmentAwbMutation,
  useGenerateShipmentLabelMutation,
  useScheduleShipmentPickupMutation,
  useCancelShipmentMutation,
  useReconcileShipmentsMutation,
  useGetMyNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetMyReturnsQuery,
  useCreateReturnRequestMutation,
} = orderApi;
