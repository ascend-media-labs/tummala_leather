import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useState } from 'react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Button, Card, Input } from '../../components/common/index.js';
import { useLazyTrackOrderPublicQuery } from '../../features/customer/orderApi.js';

export default function TrackOrderPage() {
  const copy = useStoreCopy('TrackOrder');

  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [triggerTrack, { data, isFetching, error }] = useLazyTrackOrderPublicQuery();

  const order = data?.data?.order;
  const shipment = data?.data?.shipment;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    triggerTrack({ orderNumber: orderNumber.trim(), phone: phone.trim() });
  };

  return (
    <div className="py-10">
      <SeoHead title="Track Your Order — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.trackOrder }]} />

      <Card className="mt-6 p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-espresso-900">{copy.trackYourOrder}</h1>
        <p className="mt-1 text-sm text-espresso-700">{copy.enterYourOrderNumberAndShipping}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label={copy.orderNumber}
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={copy.tg20261224Abcd}
          />
          <Input
            label={copy.phoneNumber}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={copy.text9876543210}
          />
          <Button type="submit" variant="editorial" className="w-full" isLoading={isFetching}>
            {copy.trackOrder}
          </Button>
        </form>

        {error && (
          <p className="mt-4 text-center text-xs text-pastel-terracotta">
            {error?.data?.message || 'Order not found'}
          </p>
        )}

        {order && (
          <div className="mt-6 space-y-4 border-t border-beige-200 pt-5">
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg font-semibold">{order.orderNumber}</span>
              <Badge variant="espresso">{order.status.replace(/_/g, ' ')}</Badge>
            </div>

            {shipment && (
              <div className="rounded-xl bg-beige-100/70 p-3.5 text-xs">
                <p className="font-semibold text-espresso-900">
                  {copy.courier} {shipment.courierName || 'Shiprocket Partner'} {copy.awb}{' '}
                  <span className="font-mono">{shipment.awbCode || 'Pending'}</span>
                </p>
                <p className="mt-1 text-espresso-700">
                  {copy.shipmentStatus} {shipment.status?.replace(/_/g, ' ')}
                </p>
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-espresso-700">
                {copy.deliveryTimeline}
              </p>
              <ul className="space-y-2 border-l-2 border-beige-300 pl-4 text-xs text-espresso-700">
                {(shipment?.trackingEvents?.length
                  ? shipment.trackingEvents
                  : order.timeline || []
                ).map((t, idx) => (
                  <li key={idx}>
                    <strong className="text-espresso-900">{t.status.replace(/_/g, ' ')}</strong> —{' '}
                    {t.description || t.note} {t.location ? `(${t.location}) ` : ''}
                    <span className="block text-[11px] opacity-75">
                      {new Date(t.timestamp).toLocaleString('en-IN')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
