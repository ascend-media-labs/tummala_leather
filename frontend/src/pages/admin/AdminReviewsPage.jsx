import { useState } from 'react';
import {
  BarChart3,
  CheckCircle,
  Eye,
  MessageSquare,
  Search,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useDeleteAdminReviewMutation,
  useGetAdminReviewsQuery,
  useModerateAdminReviewMutation,
} from '../../features/admin/adminApi.js';

function formatDate(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AdminReviewsPage() {
  const [tab, setTab] = useState('reviews');
  const [filters, setFilters] = useState({
    q: '',
    status: '',
    rating: '',
    verifiedOnly: '',
  });
  const [selectedReview, setSelectedReview] = useState(null);
  const [replyText, setReplyText] = useState('');

  const { data, isLoading } = useGetAdminReviewsQuery(filters);
  const [moderate, { isLoading: moderating }] = useModerateAdminReviewMutation();
  const [deleteReview, { isLoading: deleting }] = useDeleteAdminReviewMutation();

  const reviews = data?.data?.reviews || [];
  const productAnalytics = data?.data?.productAnalytics || [];
  const summary = data?.data?.summary || {};

  const openReview = (row) => {
    setSelectedReview(row);
    setReplyText(row.adminReply?.message || '');
  };

  const handleModerate = async (id, status, extra = {}) => {
    try {
      await moderate({ id, status, ...extra }).unwrap();
      toast.success(`Review marked ${status}`);
      if (selectedReview && selectedReview._id === id) {
        setSelectedReview((prev) => (prev ? { ...prev, status } : null));
      }
    } catch {
      toast.error('Unable to moderate review');
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedReview || !replyText.trim()) return;
    try {
      await moderate({
        id: selectedReview._id,
        adminReply: replyText.trim(),
      }).unwrap();
      toast.success('Reply saved');
      setSelectedReview((prev) =>
        prev ? { ...prev, adminReply: { message: replyText.trim(), repliedAt: new Date() } } : null
      );
    } catch {
      toast.error('Unable to save reply');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteReview(id).unwrap();
      toast.success('Review deleted');
      if (selectedReview && selectedReview._id === id) setSelectedReview(null);
    } catch {
      toast.error('Unable to delete review');
    }
  };

  const columns = [
    {
      key: 'product',
      header: 'Product',
      render: (r) => (
        <div>
          <p className="font-semibold text-espresso-900">{r.product?.name || '—'}</p>
          <p className="text-[11px] text-espresso-600">{formatDate(r.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'Customer',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-espresso-900">{r.user?.name || '—'}</p>
          {r.isVerifiedPurchase && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
              <CheckCircle className="h-3 w-3" />
              Verified Purchase
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (r) => (
        <span className="font-semibold text-amber-700">{r.rating} ★</span>
      ),
    },
    {
      key: 'comment',
      header: 'Review & Media',
      render: (r) => (
        <div className="max-w-xs text-xs">
          {r.title && <p className="font-semibold text-espresso-900">{r.title}</p>}
          <p className="line-clamp-2 text-espresso-700">{r.comment}</p>
          {r.images?.length > 0 && (
            <p className="mt-0.5 text-[11px] text-leather-600">
              {r.images.length} photo(s) attached
            </p>
          )}
          {r.adminReply?.message && (
            <p className="mt-0.5 text-[11px] text-emerald-700">Replied</p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          variant={
            r.status === 'approved'
              ? 'sage'
              : r.status === 'rejected' || r.status === 'spam'
                ? 'danger'
                : 'tan'
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1">
          <Button variant="secondary" size="sm" onClick={() => openReview(r)}>
            <Eye className="h-3.5 w-3.5" />
            View / Reply
          </Button>
          {r.status !== 'approved' && (
            <Button variant="primary" size="sm" onClick={() => handleModerate(r._id, 'approved')}>
              Approve
            </Button>
          )}
          {r.status !== 'rejected' && (
            <Button variant="danger" size="sm" onClick={() => handleModerate(r._id, 'rejected')}>
              Reject
            </Button>
          )}
        </div>
      ),
    },
  ];

  const analyticsColumns = [
    {
      key: 'productName',
      header: 'Product',
      render: (p) => <span className="font-semibold text-espresso-900">{p.productName}</span>,
    },
    {
      key: 'averageRating',
      header: 'Avg Rating',
      render: (p) => <span className="font-semibold text-amber-700">{p.averageRating} ★</span>,
    },
    { key: 'totalReviews', header: 'Total' },
    { key: 'approvedCount', header: 'Approved' },
    { key: 'pendingCount', header: 'Pending' },
    { key: 'verifiedCount', header: 'Verified' },
    {
      key: 'breakdown',
      header: '5★ / 4★ / 3★ / 2★ / 1★',
      render: (p) => (
        <span className="font-mono text-xs text-espresso-700">
          {p.breakdown?.[5] || 0} / {p.breakdown?.[4] || 0} / {p.breakdown?.[3] || 0} /{' '}
          {p.breakdown?.[2] || 0} / {p.breakdown?.[1] || 0}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SeoHead title="Ratings & Reviews — Tummala Admin" />

      <div>
        <h1 className="text-2xl font-semibold text-espresso-900">
          Ratings &amp; Reviews Management
        </h1>
        <p className="mt-1 text-sm text-espresso-700">
          Moderate customer reviews, inspect uploaded photos, reply, and track product ratings.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Total Reviews</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {summary.totalReviews ?? reviews.length}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Average Rating</p>
          <p className="mt-1 text-xl font-semibold text-amber-700">
            {summary.averageRating ?? 0} ★
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Pending Moderation</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {summary.pendingCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Verified Purchases</p>
          <p className="mt-1 text-xl font-semibold text-emerald-700">
            {summary.verifiedCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Flagged Spam</p>
          <p className="mt-1 text-xl font-semibold text-red-700">
            {summary.spamCount ?? 0}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-beige-200">
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'reviews'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <Star className="h-4 w-4" />
          Customer Reviews
        </button>
        <button
          type="button"
          onClick={() => setTab('analytics')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'analytics'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Product Rating Analytics ({productAnalytics.length})
        </button>
      </div>

      {tab === 'reviews' ? (
        <>
          <div className="grid gap-3 rounded-xl border border-beige-200 bg-white p-3 sm:grid-cols-4">
            <Input
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Search product, customer, comment..."
              leftIcon={<Search className="h-4 w-4" />}
            />
            <SelectDropdown
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
                { value: 'spam', label: 'Spam / Inappropriate' },
              ]}
            />
            <SelectDropdown
              value={filters.rating}
              onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
              options={[
                { value: '', label: 'All Ratings' },
                { value: '5', label: '5 Stars' },
                { value: '4', label: '4 Stars' },
                { value: '3', label: '3 Stars' },
                { value: '2', label: '2 Stars' },
                { value: '1', label: '1 Star' },
              ]}
            />
            <SelectDropdown
              value={filters.verifiedOnly}
              onChange={(e) => setFilters({ ...filters, verifiedOnly: e.target.value })}
              options={[
                { value: '', label: 'All Buyers' },
                { value: 'true', label: 'Verified Purchases Only' },
              ]}
            />
          </div>

          <DataTable
            columns={columns}
            data={reviews}
            isLoading={isLoading}
            emptyTitle="No customer reviews found"
          />
        </>
      ) : (
        <DataTable
          columns={analyticsColumns}
          data={productAnalytics}
          isLoading={isLoading}
          emptyTitle="No product rating analytics yet"
        />
      )}

      {/* Review Inspection, Spam Moderation & Reply Modal */}
      <Dialog
        open={Boolean(selectedReview)}
        onClose={() => setSelectedReview(null)}
        title={`Review — ${selectedReview?.product?.name || ''}`}
      >
        {selectedReview && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-beige-200 bg-beige-50/50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-espresso-900">
                  {selectedReview.user?.name || 'Customer'} •{' '}
                  <span className="text-amber-700">{selectedReview.rating} ★</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {selectedReview.isVerifiedPurchase && (
                    <Badge variant="sage">Verified Purchase</Badge>
                  )}
                  <Badge variant="tan">{selectedReview.status}</Badge>
                </div>
              </div>
              {selectedReview.title && (
                <p className="mt-2 font-semibold text-espresso-900">{selectedReview.title}</p>
              )}
              <p className="mt-1 leading-relaxed text-espresso-800">{selectedReview.comment}</p>

              {selectedReview.images?.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 font-semibold text-espresso-700">Customer Uploaded Photos:</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedReview.images.map((img, idx) => {
                      const src = typeof img === 'string' ? img : img?.url;
                      return (
                        <a
                          key={idx}
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          className="h-16 w-16 overflow-hidden rounded-lg border border-beige-300 bg-white"
                        >
                          <img
                            src={src}
                            alt={`Customer photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Moderation Actions */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                isLoading={moderating}
                onClick={() => handleModerate(selectedReview._id, 'approved')}
              >
                Approve
              </Button>
              <Button
                variant="secondary"
                size="sm"
                isLoading={moderating}
                onClick={() => handleModerate(selectedReview._id, 'rejected')}
              >
                Reject
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={moderating}
                onClick={() =>
                  handleModerate(selectedReview._id, 'spam', {
                    moderationReason: 'Marked as spam / inappropriate content',
                  })
                }
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Mark Spam
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deleting}
                onClick={() => handleDelete(selectedReview._id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>

            {/* Admin Reply */}
            <form onSubmit={handleReplySubmit} className="space-y-2 border-t border-beige-200 pt-3">
              <Input
                label="Reply to Customer Review"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write an official Tummala Atelier response..."
              />
              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setSelectedReview(null)}>
                  Close
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={moderating}>
                  <MessageSquare className="h-3.5 w-3.5" />
                  Save Reply
                </Button>
              </div>
            </form>
          </div>
        )}
      </Dialog>
    </div>
  );
}
