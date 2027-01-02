import PayOrderButton from '../../components/customer/PayOrderButton.jsx';
import { useMemo, useState } from 'react';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import { Search, Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { useGetMyOrdersQuery } from '../../features/customer/orderApi.js';
import {
  useGetMyReviewsQuery,
  useSubmitProductReviewMutation,
} from '../../features/customer/catalogApi.js';

const REVIEW_ELIGIBLE_STATUSES = new Set(['delivered', 'return_requested', 'returned', 'refunded']);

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
  const { data: myReviewsData } = useGetMyReviewsQuery();
  const [submitReview, { isLoading: submittingReview }] = useSubmitProductReviewMutation();
  const orders = data?.data?.orders || [];

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const query = search.trim().replace(/^#/, '').toLowerCase();
  const statuses = [...new Set(orders.map((order) => order.status))];
  const filteredOrders = orders.filter(
    (order) =>
      (!status || order.status === status) &&
      String(order.orderNumber || '')
        .toLowerCase()
        .includes(query)
  );

  const reviewedProductIds = useMemo(
    () =>
      new Set(
        (myReviewsData?.data?.reviews || [])
          .map((r) => String(r.product?._id || r.product || ''))
          .filter(Boolean)
      ),
    [myReviewsData]
  );

  const [reviewOrder, setReviewOrder] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const reviewableItems = useMemo(() => {
    if (!reviewOrder) return [];
    const seen = new Set();
    return (reviewOrder.items || []).filter((item) => {
      const pid = String(item.product?._id || item.product || '');
      if (!pid || seen.has(pid) || reviewedProductIds.has(pid)) return false;
      seen.add(pid);
      return true;
    });
  }, [reviewOrder, reviewedProductIds]);

  const openReviewModal = (order) => {
    const firstUnreviewed = (order.items || []).find((item) => {
      const pid = String(item.product?._id || item.product || '');
      return pid && !reviewedProductIds.has(pid);
    });
    setReviewOrder(order);
    setSelectedProductId(String(firstUnreviewed?.product?._id || firstUnreviewed?.product || ''));
    setRating(5);
    setTitle('');
    setComment('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error('Please select a product to review');
      return;
    }
    if (!comment.trim()) {
      toast.error('Please write your review comment');
      return;
    }
    try {
      await submitReview({
        productId: selectedProductId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      }).unwrap();
      toast.success('Thank you! Your review has been submitted.');
      setReviewOrder(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to submit review');
    }
  };

  return (
    <div>
      <SeoHead title="My Orders — Tummala Group" />
      <div className="account-heading">
        <div>
          <h1>{copy.myOrders}</h1>
          <p className="mt-1 text-xs text-espresso-600">
            Track deliveries, download invoices and manage your orders.
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
          <label className="flex min-w-32 flex-1 items-center gap-2 rounded-full border border-[#E4DCD5] px-3 sm:w-48">
            <Search size={15} className="shrink-0 text-espresso-600" />
            <input
              aria-label="Search by order number"
              type="search"
              placeholder="Search order #"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-0 flex-1 py-2.5 text-sm"
            />
          </label>
          <select
            aria-label="Filter by order status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="min-w-0 max-w-full rounded-full border border-[#E4DCD5] bg-white px-3 py-2.5 text-xs capitalize"
          >
            <option value="">All orders</option>
            {statuses.map((value) => (
              <option value={value} key={value}>
                {value.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-espresso-700">{copy.loadingYourOrders}</p>
      ) : orders.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={copy.noOrdersPlacedYet}
            description={copy.onceYouPlaceAnOrderYou}
            action={
              <Link to="/shop">
                <span className="inline-block rounded-full bg-[#492914] px-6 py-2.5 text-sm font-semibold text-white">
                  {copy.startShopping}
                </span>
              </Link>
            }
          />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-10 text-center">
          <p role="status" className="text-center text-sm">
            No matching orders
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatus('');
            }}
            className="mt-3 text-sm font-medium underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="account-list">
          {filteredOrders.map((order) => {
            const isReviewEligible = REVIEW_ELIGIBLE_STATUSES.has(order.status);
            const hasUnreviewedItem =
              isReviewEligible &&
              (order.items || []).some((item) => {
                const pid = String(item.product?._id || item.product || '');
                return pid && !reviewedProductIds.has(pid);
              });

            return (
              <article
                key={order._id}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
              >
                <div>
                  <Link
                    to={`/orders/${order._id}`}
                    className="text-base font-semibold text-espresso-900 underline-offset-4 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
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
                  <PayOrderButton order={order} mode={data.data.razorpayMode} />
                  {isReviewEligible &&
                    (hasUnreviewedItem ? (
                      <Button variant="editorial" size="sm" onClick={() => openReviewModal(order)}>
                        <Star className="h-3.5 w-3.5" />
                        Write Review
                      </Button>
                    ) : (
                      <Badge variant="neutral">Reviewed</Badge>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-review-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-beige-200 bg-ivory-50 p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-beige-200 pb-3">
              <div>
                <h2
                  id="order-review-modal-title"
                  className="font-serif text-xl font-semibold text-espresso-900"
                >
                  Write a Review
                </h2>
                <p className="mt-0.5 text-xs text-espresso-600">Order {reviewOrder.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                aria-label="Close review modal"
                className="rounded-full p-1 text-espresso-600 hover:bg-beige-100 hover:text-espresso-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              {reviewableItems.length > 1 && (
                <div>
                  <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-espresso-700">
                    Product
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
                  >
                    {reviewableItems.map((item) => {
                      const pid = String(item.product?._id || item.product || '');
                      return (
                        <option key={pid} value={pid}>
                          {item.productName}
                          {item.variantLabel ? ` (${item.variantLabel})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div>
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-espresso-700">
                  Rating
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating ? 'fill-leather-500 text-leather-500' : 'text-beige-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-espresso-700">
                  Review Title (Optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Great leather quality"
                  className="w-full rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-espresso-700">
                  Your Review
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  required
                  maxLength={1000}
                  placeholder="Share your experience with the leather, stitching, and fit..."
                  className="w-full rounded-lg border border-beige-300 bg-white px-3 py-2 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setReviewOrder(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="editorial" size="sm" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
