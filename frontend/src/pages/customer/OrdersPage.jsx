import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Button, Card } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { useGetMyOrdersQuery } from '../../features/customer/orderApi.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function OrdersPage() {
  const copy = useStoreCopy('Orders');

  const { data, isLoading } = useGetMyOrdersQuery();
  const orders = data?.data?.orders || [];

  return (
    <div className="py-8">
      <SeoHead title="My Orders — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.myOrders }]} />

      <h1 className="mt-4 border-b border-beige-200 pb-5 text-3xl font-semibold text-espresso-900">
        {copy.myOrders}
      </h1>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-espresso-700">{copy.loadingYourOrders}</p>
      ) : orders.length === 0 ? (
        <div className="py-14">
          <EmptyState
            title={copy.noOrdersPlacedYet}
            description={copy.onceYouPlaceAnOrderYou}
            action={
              <Link to="/shop">
                <Button variant="editorial">{copy.startShopping}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <Card key={order._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="font-serif text-lg font-semibold text-espresso-900">
                  {order.orderNumber}
                </p>
                <p className="mt-0.5 text-xs text-espresso-700">
                  {new Date(order.createdAt).toLocaleDateString('en-IN')} • {order.items.length}{' '}
                  {copy.itemS}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {order.status === 'pending_payment' ? (
                  <Link to={`/payment-pending/${order._id}`}>
                    <Badge variant="tan" className="cursor-pointer hover:opacity-85">
                      {order.status.replace(/_/g, ' ')}
                    </Badge>
                  </Link>
                ) : (
                  <Badge variant="tan">{order.status.replace(/_/g, ' ')}</Badge>
                )}
                <span className="text-sm font-semibold text-espresso-900">
                  {formatInr(order.pricing?.grandTotalPaise)}
                </span>
                {order.status === 'pending_payment' && (
                  <Link to={`/payment-pending/${order._id}`}>
                    <Button variant="editorial" size="sm">
                      Complete Payment
                    </Button>
                  </Link>
                )}
                <Link to={`/orders/${order._id}`}>
                  <Button variant="secondary" size="sm">
                    {copy.viewDetails}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
