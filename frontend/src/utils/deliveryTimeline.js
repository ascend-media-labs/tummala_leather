export function deliveryTimeline(order, shipment) {
  const events = shipment?.trackingEvents?.length ? shipment.trackingEvents : order.timeline || [];
  const awaitingPayment = order.status === 'pending_payment' && order.paymentStatus !== 'captured';

  return events
    .filter((event) => event.status !== 'pending_payment' || awaitingPayment)
    .map((event) => {
      const value = event.timestamp ?? event.createdAt;
      const date = value ? new Date(value) : null;
      return {
        ...event,
        displayDate: date && Number.isFinite(date.getTime()) ? date.toLocaleString('en-IN') : '',
      };
    });
}
