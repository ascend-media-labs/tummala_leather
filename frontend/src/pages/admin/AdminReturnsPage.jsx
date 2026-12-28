import { useState } from 'react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable } from '../../components/common/index.js';
import {
  useGetAdminReturnsQuery,
  useUpdateAdminReturnStatusMutation,
} from '../../features/admin/adminApi.js';

export default function AdminReturnsPage() {
  const { data, isLoading } = useGetAdminReturnsQuery();
  const [updateStatus] = useUpdateAdminReturnStatusMutation();
  const [busyId, setBusyId] = useState(null);
  const returns = data?.data?.returns || [];

  const handleAction = async (id, status, extra = {}) => {
    setBusyId(id);
    try {
      await updateStatus({ id, status, ...extra }).unwrap();
      toast.success(`Return updated to ${status.replace(/_/g, ' ')}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update return');
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      key: 'returnNumber',
      header: 'Return ID',
      render: (r) => <span className="font-semibold">{r.returnNumber}</span>,
    },
    { key: 'order', header: 'Order', render: (r) => r.order?.orderNumber || '—' },
    { key: 'customer', header: 'Customer', render: (r) => r.user?.name || '—' },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant="tan">{r.status.replace(/_/g, ' ')}</Badge>,
    },
    {
      key: 'actions',
      header: 'Workflow Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          {r.status === 'requested' && (
            <>
              <Button
                variant="primary"
                size="sm"
                disabled={busyId === r._id}
                onClick={() => handleAction(r._id, 'approved')}
              >
                Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={busyId === r._id}
                onClick={() => handleAction(r._id, 'rejected')}
              >
                Reject
              </Button>
            </>
          )}
          {r.status === 'approved' && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busyId === r._id}
              onClick={() => handleAction(r._id, 'pickup_scheduled')}
            >
              Arrange Reverse Pickup
            </Button>
          )}
          {r.status === 'pickup_scheduled' && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busyId === r._id}
              onClick={() => handleAction(r._id, 'received')}
            >
              Mark Received
            </Button>
          )}
          {r.status === 'received' && (
            <>
              <Button
                variant="primary"
                size="sm"
                disabled={busyId === r._id}
                onClick={() => handleAction(r._id, 'inspected', { qcPassed: true })}
              >
                QC Pass & Restock
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={busyId === r._id}
                onClick={() => handleAction(r._id, 'inspected', { qcPassed: false })}
              >
                QC Fail
              </Button>
            </>
          )}
          {r.status === 'inspected' && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busyId === r._id}
              onClick={() => handleAction(r._id, 'completed')}
            >
              Complete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Returns — Tummala Admin" />
      <h1 className="text-2xl font-semibold text-espresso-900">Returns & Quality Check</h1>
      <DataTable
        columns={columns}
        data={returns}
        isLoading={isLoading}
        emptyTitle="No return requests"
      />
    </div>
  );
}
