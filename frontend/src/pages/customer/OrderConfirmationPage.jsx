import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card } from '../../components/common/index.js';
import { ErrorState } from '../../components/FeedbackStates.jsx';
import { useGetOrderByIdQuery } from '../../features/customer/orderApi.js';
import { trackPurchase } from '../../utils/analytics.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function OrderConfirmationPage() {
  const copy = useStoreCopy('OrderConfirmation');

  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(id);
  const order = data?.data?.order;

  useEffect(() => {
    if (order?.orderNumber) {
      trackPurchase(order);
    }
  }, [order?.orderNumber]);

  if (isLoading) {
    return (
      <p className="py-16 text-center text-sm text-espresso-700">{copy.loadingConfirmation}</p>
    );
  }

  if (isError || !order) {
    return (
      <div className="py-16">
        <ErrorState title={copy.orderNotFound} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="py-14">
      <SeoHead title={`Order Confirmed ${order.orderNumber} — Tummala Group`} noindex />
      <Card className="p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-pastel-sage" />
        <h1 className="mt-4 text-3xl font-semibold text-espresso-900">
          {copy.thankYouForYourOrder}
        </h1>
        <p className="mt-2 text-sm text-espresso-700">
          {copy.order} <strong className="text-espresso-900">{order.orderNumber}</strong> {copy.is}{' '}
          <Badge variant="sage">{order.status.replace(/_/g, ' ')}</Badge>
        </p>

        <div className="mt-6 rounded-xl border border-beige-200 bg-ivory-100 p-4 text-left text-xs">
          <div className="flex justify-between">
            <span className="text-espresso-700">{copy.totalPaidPayable}</span>
            <span className="font-semibold text-espresso-900">
              {formatInr(order.pricing?.grandTotalPaise)}
            </span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-espresso-700">{copy.deliveringTo}</span>
            <span className="text-espresso-900">
              {order.shippingAddress?.city}, {order.shippingAddress?.pincode}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to={`/orders/${order._id}`}>
            <Button variant="editorial">
              <Package className="h-4 w-4" />
              {copy.viewOrderDetails}
            </Button>
          </Link>
          <Link to="/shop">
            <Button variant="secondary">{copy.continueShopping}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
