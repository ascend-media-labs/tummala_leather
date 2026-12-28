import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable } from '../../components/common/index.js';
import {
  useGetAdminReviewsQuery,
  useModerateAdminReviewMutation,
} from '../../features/admin/adminApi.js';

export default function AdminReviewsPage() {
  const { data, isLoading } = useGetAdminReviewsQuery();
  const [moderate] = useModerateAdminReviewMutation();
  const reviews = data?.data?.reviews || [];

  const handleModerate = async (id, status) => {
    try {
      await moderate({ id, status }).unwrap();
      toast.success(`Review ${status}`);
    } catch {
      toast.error('Unable to moderate review');
    }
  };

  const columns = [
    { key: 'product', header: 'Product', render: (r) => r.product?.name || '—' },
    { key: 'user', header: 'Customer', render: (r) => r.user?.name || '—' },
    { key: 'rating', header: 'Rating', render: (r) => `${r.rating} ★` },
    { key: 'comment', header: 'Comment', render: (r) => <span className="line-clamp-2 max-w-xs text-xs">{r.comment}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={r.status === 'approved' ? 'sage' : 'tan'}>{r.status}</Badge> },
    {
      key: 'actions',
      header: 'Moderate',
      render: (r) => (
        <div className="flex gap-1.5">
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

  return (
    <div className="space-y-6">
      <SeoHead title="Reviews — Tummala Admin" />
      <h1 className="text-2xl font-semibold text-espresso-900">Reviews Moderation</h1>
      <DataTable columns={columns} data={reviews} isLoading={isLoading} emptyTitle="No customer reviews yet" />
    </div>
  );
}
