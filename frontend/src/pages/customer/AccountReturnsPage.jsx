import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge } from '../../components/common/index.js';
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
  const copy = useStoreCopy('AccountReturns');

  const { data, isLoading } = useGetMyReturnsQuery();
  const returns = data?.data?.returns || [];
  const refunds = data?.data?.refunds || [];

  return (
    <div className="space-y-8">
      <SeoHead title="Returns & Refunds — Tummala Group" />

      <div>
        <div className="account-heading">
          <h1>{copy.returnRequests}</h1>
        </div>
        <p className="mt-1 text-xs text-espresso-700">{copy.submitReturnRequestsDirectlyFromAny}</p>

        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.loadingReturnRequests}</p>
        ) : returns.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={copy.noReturnRequests}
              description={copy.deliveredOrdersWithinTheReturnWindow}
            />
          </div>
        ) : (
          <div className="account-list mt-4">
            {returns.map((ret) => (
              <article
                key={ret._id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div>
                  <p className="font-serif text-lg font-semibold text-espresso-900">
                    {ret.returnNumber}
                  </p>
                  <p className="text-xs text-espresso-700">
                    {copy.order} {ret.order?.orderNumber || '—'} {copy.reason} {ret.reason}
                  </p>
                </div>
                <Badge variant="tan">{ret.status.replace(/_/g, ' ')}</Badge>
              </article>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold text-espresso-900">{copy.refundStatus}</h2>
        {refunds.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={copy.noRefundsInitiated}
              description={copy.refundStatusUpdatesWillAppearHere}
            />
          </div>
        ) : (
          <div className="account-list mt-4">
            {refunds.map((ref) => (
              <article
                key={ref._id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-espresso-900">
                    {copy.order2} {ref.order?.orderNumber || '—'} • {formatInr(ref.amountPaise)}
                  </p>
                  <p className="text-xs text-espresso-700">
                    {copy.method} {ref.method}
                  </p>
                </div>
                <Badge variant={ref.status === 'processed' ? 'sage' : 'tan'}>{ref.status}</Badge>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
