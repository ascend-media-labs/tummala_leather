import { useState } from 'react';
import { RefreshCw, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useAssignShipmentAwbMutation,
  useCancelShipmentMutation,
  useGenerateShipmentLabelMutation,
  useGetAdminShipmentsQuery,
  useReconcileShipmentsMutation,
  useScheduleShipmentPickupMutation,
} from '../../features/customer/orderApi.js';

const SHIPMENT_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'label_generated', label: 'AWB / Label Generated' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'rto_initiated', label: 'RTO Initiated' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminShipmentsPage() {
  const [status, setStatus] = useState('');
  const { data, isLoading } = useGetAdminShipmentsQuery(status);
  const [assignAwb] = useAssignShipmentAwbMutation();
  const [generateLabel] = useGenerateShipmentLabelMutation();
  const [schedulePickup] = useScheduleShipmentPickupMutation();
  const [cancelShipment] = useCancelShipmentMutation();
  const [reconcile, { isLoading: reconciling }] = useReconcileShipmentsMutation();

  const shipments = data?.data?.shipments || [];

  const handleAssignAwb = async (id) => {
    try {
      await assignAwb(id).unwrap();
      toast.success('AWB assigned');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to assign AWB');
    }
  };

  const handleLabel = async (id) => {
    try {
      const res = await generateLabel(id).unwrap();
      if (res.data?.labelUrl) {
        window.open(res.data.labelUrl, '_blank', 'noopener,noreferrer');
      }
      toast.success('Label ready');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to generate label');
    }
  };

  const handlePickup = async (id) => {
    try {
      await schedulePickup(id).unwrap();
      toast.success('Pickup scheduled');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to schedule pickup');
    }
  };

  const handleCancel = async (id) => {
    try {
      await cancelShipment(id).unwrap();
      toast.success('Shipment cancelled');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to cancel shipment');
    }
  };

  const handleReconcile = async () => {
    try {
      const res = await reconcile().unwrap();
      toast.success(
        `Checked ${res.data.checked} shipment(s), updated ${res.data.updatedCount}`
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Reconciliation failed');
    }
  };

  const columns = [
    {
      key: 'order',
      header: 'Order',
      render: (row) => (
        <span className="font-semibold text-espresso-900">
          {row.order?.orderNumber || '—'}
        </span>
      ),
    },
    {
      key: 'destination',
      header: 'Destination',
      render: (row) =>
        row.order?.shippingAddress
          ? `${row.order.shippingAddress.city}, ${row.order.shippingAddress.pincode}`
          : '—',
    },
    {
      key: 'awb',
      header: 'AWB / Courier',
      render: (row) => (
        <div className="text-xs">
          <p className="font-mono font-medium text-espresso-900">{row.awbCode || 'Unassigned'}</p>
          {row.courierName && <p className="text-espresso-700">{row.courierName}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          variant={
            row.status === 'delivered'
              ? 'sage'
              : row.status === 'cancelled' || row.status.startsWith('rto')
                ? 'danger'
                : 'tan'
          }
        >
          {row.status.replace(/_/g, ' ')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {!row.awbCode && row.status !== 'cancelled' && (
            <Button variant="secondary" size="sm" onClick={() => handleAssignAwb(row._id)}>
              Assign AWB
            </Button>
          )}
          {row.awbCode && row.status !== 'cancelled' && (
            <>
              <Button variant="secondary" size="sm" onClick={() => handleLabel(row._id)}>
                Label
              </Button>
              {row.status === 'label_generated' && (
                <Button variant="primary" size="sm" onClick={() => handlePickup(row._id)}>
                  Schedule Pickup
                </Button>
              )}
            </>
          )}
          {!['delivered', 'cancelled'].includes(row.status) && (
            <Button variant="danger" size="sm" onClick={() => handleCancel(row._id)}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Shipments — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-espresso-900">
            <Truck className="h-5 w-5 text-leather-600" />
            Shipments & Pan-India Dispatch
          </h1>
          <p className="mt-1 text-sm text-espresso-700">
            Shiprocket Sandbox mode active. Assign AWB, generate labels, and schedule pickups.
          </p>
        </div>

        <Button variant="secondary" isLoading={reconciling} onClick={handleReconcile}>
          <RefreshCw className="h-4 w-4" />
          Reconcile Tracking
        </Button>
      </div>

      <div className="w-52">
        <SelectDropdown
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={SHIPMENT_STATUS_OPTIONS}
        />
      </div>

      <DataTable
        columns={columns}
        data={shipments}
        isLoading={isLoading}
        emptyTitle="No shipments created yet"
        emptyDescription="Create shipments from confirmed orders in the Orders tab."
      />
    </div>
  );
}
