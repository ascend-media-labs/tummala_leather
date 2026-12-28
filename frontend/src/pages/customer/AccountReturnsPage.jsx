import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Card } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { useGetMyReturnsQuery } from '../../features/customer/orderApi.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function AccountReturnsPage() {
  const { data, isLoading } = useGetMyReturnsQuery();
  const returns = data?.data?.returns || [];
  const refunds = data?.data?.refunds || [];

  return (
    <div className="space-y-8">
      <SeoHead title="Returns & Refunds — Tummala Group" />

      <div>
        <h2 className="text-2xl font-semibold text-espresso-900">Return Requests</h2>
        <p className="mt-1 text-xs text-espresso-700">
          Submit return requests directly from any eligible delivered order in My Orders.
        </p>

        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">Loading return requests...</p>
        ) : returns.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No return requests"
              description="Delivered orders within the return window are eligible for returns."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {returns.map((ret) => (
              <Card key={ret._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-serif text-lg font-semibold text-espresso-900">
                    {ret.returnNumber}
                  </p>
                  <p className="text-xs text-espresso-700">
                    Order: {ret.order?.orderNumber || '—'} • Reason: {ret.reason}
                  </p>
                </div>
                <Badge variant="tan">{ret.status.replace(/_/g, ' ')}</Badge>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-2xl font-semibold text-espresso-900">Refund Status</h2>
        {refunds.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No refunds initiated"
              description="Refund status updates will appear here once a return is approved."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {refunds.map((ref) => (
              <Card key={ref._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-sm font-semibold text-espresso-900">
                    Order {ref.order?.orderNumber || '—'} • {formatInr(ref.amountPaise)}
                  </p>
                  <p className="text-xs text-espresso-700">Method: {ref.method}</p>
                </div>
                <Badge variant={ref.status === 'processed' ? 'sage' : 'tan'}>
                  {ref.status}
                </Badge>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
