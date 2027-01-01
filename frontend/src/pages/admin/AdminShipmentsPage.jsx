import { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  Truck,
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
  useAssignShipmentAwbMutation,
  useCancelShipmentMutation,
  useGenerateShipmentLabelMutation,
  useGetAdminShipmentsQuery,
  useReconcileShipmentsMutation,
  useScheduleShipmentPickupMutation,
} from '../../features/customer/orderApi.js';
import {
  useCreateDeliveryChargeMutation,
  useDeleteDeliveryChargeMutation,
  useGetAdminReturnsQuery,
  useGetAdminSettingsQuery,
  useGetDeliveryChargesQuery,
  useUpdateAdminReturnStatusMutation,
  useUpdateAdminSettingsMutation,
  useUpdateDeliveryChargeMutation,
} from '../../features/admin/adminApi.js';

const SHIPMENT_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'label_generated', label: 'AWB / Label Generated' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'rto_initiated', label: 'RTO Initiated' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminShipmentsPage() {
  const [tab, setTab] = useState('shipments');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [selectedShipment, setSelectedShipment] = useState(null);

  const { data, isLoading } = useGetAdminShipmentsQuery(status);
  const { data: deliveryChargesData, isLoading: loadingDeliveryCharges } = useGetDeliveryChargesQuery();
  const [createDeliveryCharge, { isLoading: creatingDeliveryCharge }] = useCreateDeliveryChargeMutation();
  const [updateDeliveryCharge, { isLoading: updatingDeliveryCharge }] = useUpdateDeliveryChargeMutation();
  const [deleteDeliveryCharge] = useDeleteDeliveryChargeMutation();

  const [editingChargeId, setEditingChargeId] = useState(null);
  const [chargeFormOpen, setChargeFormOpen] = useState(false);
  const [chargeForm, setChargeForm] = useState({
    stateName: '',
    chargeInr: 99,
    freeAboveInr: '',
    estimatedDaysMin: 3,
    estimatedDaysMax: 6,
    isActive: true,
  });

  const deliveryCharges = deliveryChargesData?.data?.charges || [];

  const openAddCharge = () => {
    setEditingChargeId(null);
    setChargeForm({
      stateName: '',
      chargeInr: 99,
      freeAboveInr: '',
      estimatedDaysMin: 3,
      estimatedDaysMax: 6,
      isActive: true,
    });
    setChargeFormOpen(true);
  };

  const openEditCharge = (c) => {
    setEditingChargeId(c._id);
    setChargeForm({
      stateName: c.stateName || '',
      chargeInr: Math.round((c.chargePaise ?? 9900) / 100),
      freeAboveInr:
        c.freeAbovePaise !== null && c.freeAbovePaise !== undefined
          ? Math.round(c.freeAbovePaise / 100)
          : '',
      estimatedDaysMin: c.estimatedDaysMin ?? 3,
      estimatedDaysMax: c.estimatedDaysMax ?? 6,
      isActive: c.isActive !== false,
    });
    setChargeFormOpen(true);
  };

  const handleSaveDeliveryCharge = async (e) => {
    e.preventDefault();
    if (!chargeForm.stateName.trim()) {
      toast.error('State name is required');
      return;
    }
    try {
      const payload = {
        stateName: chargeForm.stateName.trim(),
        chargeInr: Number(chargeForm.chargeInr || 0),
        freeAboveInr: chargeForm.freeAboveInr === '' ? null : Number(chargeForm.freeAboveInr),
        estimatedDaysMin: Number(chargeForm.estimatedDaysMin || 3),
        estimatedDaysMax: Number(chargeForm.estimatedDaysMax || 6),
        isActive: Boolean(chargeForm.isActive),
      };
      if (editingChargeId) {
        await updateDeliveryCharge({ id: editingChargeId, ...payload }).unwrap();
        toast.success('State delivery charge updated');
      } else {
        await createDeliveryCharge(payload).unwrap();
        toast.success('State delivery charge added');
      }
      setChargeFormOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save delivery charge');
    }
  };

  const handleDeleteDeliveryCharge = async (c) => {
    try {
      await deleteDeliveryCharge(c._id).unwrap();
      toast.success(`Removed delivery charge for ${c.stateName}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to delete delivery charge');
    }
  };
  const { data: returnsData, isLoading: loadingReturns } = useGetAdminReturnsQuery(undefined, {
    skip: tab !== 'returns',
  });
  const { data: settingsData } = useGetAdminSettingsQuery();

  const [assignAwb] = useAssignShipmentAwbMutation();
  const [generateLabel] = useGenerateShipmentLabelMutation();
  const [schedulePickup] = useScheduleShipmentPickupMutation();
  const [cancelShipment] = useCancelShipmentMutation();
  const [reconcile, { isLoading: reconciling }] = useReconcileShipmentsMutation();
  const [updateReturnStatus] = useUpdateAdminReturnStatusMutation();
  const [updateSettings, { isLoading: savingSettings }] = useUpdateAdminSettingsMutation();

  const [rules, setRules] = useState({
    defaultShippingFeeInr: 99,
    freeShippingThresholdInr: 1999,
    defaultEstimatedDaysMin: 3,
    defaultEstimatedDaysMax: 6,
    serviceablePincodesMode: 'all',
    allowedPincodesText: '',
    blockedPincodesText: '',
    locationRates: [],
    weightSlabs: [
      { maxGrams: 500, feeInr: 79 },
      { maxGrams: 1000, feeInr: 119 },
      { maxGrams: 2500, feeInr: 179 },
    ],
    codEnabled: true,
    codAdvancePercent: 20,
    codMinOrderInr: 0,
    codMaxOrderInr: 15000,
    codFeeInr: 0,
    codExcludedPincodesText: '',
  });

  useEffect(() => {
    const s = settingsData?.data?.settings;
    if (!s) return;
    const cfg = s.shippingConfig || {};
    setRules({
      defaultShippingFeeInr: Math.round((s.defaultShippingFeePaise ?? 9900) / 100),
      freeShippingThresholdInr: Math.round((s.freeShippingThresholdPaise ?? 199900) / 100),
      defaultEstimatedDaysMin: cfg.defaultEstimatedDaysMin ?? 3,
      defaultEstimatedDaysMax: cfg.defaultEstimatedDaysMax ?? 6,
      serviceablePincodesMode: cfg.serviceablePincodesMode || 'all',
      allowedPincodesText: (cfg.allowedPincodes || []).join(', '),
      blockedPincodesText: (cfg.blockedPincodes || []).join(', '),
      locationRates: (cfg.locationRates || []).map((r) => ({
        stateOrRegion: r.stateOrRegion || '',
        feeInr: Math.round((r.feePaise || 0) / 100),
        estimatedDaysMin: r.estimatedDaysMin ?? 3,
        estimatedDaysMax: r.estimatedDaysMax ?? 6,
      })),
      weightSlabs: (cfg.weightSlabs?.length
        ? cfg.weightSlabs
        : [
            { maxGrams: 500, feePaise: 7900 },
            { maxGrams: 1000, feePaise: 11900 },
            { maxGrams: 2500, feePaise: 17900 },
          ]
      ).map((w) => ({
        maxGrams: w.maxGrams || 500,
        feeInr: Math.round((w.feePaise || 0) / 100),
      })),
      codEnabled: cfg.codEnabled !== false,
      codAdvancePercent: cfg.codAdvancePercent ?? 20,
      codMinOrderInr: Math.round((cfg.codMinOrderPaise ?? 0) / 100),
      codMaxOrderInr: Math.round((cfg.codMaxOrderPaise ?? 1500000) / 100),
      codFeeInr: Math.round((cfg.codFeePaise ?? 0) / 100),
      codExcludedPincodesText: (cfg.codExcludedPincodes || []).join(', '),
    });
  }, [settingsData]);

  const shipments = useMemo(() => {
    const list = data?.data?.shipments || [];
    const qLower = q.trim().toLowerCase();
    if (!qLower) return list;
    return list.filter((s) =>
      [
        s.order?.orderNumber,
        s.awbCode,
        s.courierName,
        s.order?.shippingAddress?.city,
        s.order?.shippingAddress?.pincode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(qLower)
    );
  }, [data, q]);

  const returnsList = returnsData?.data?.returns || [];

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
      toast.success('Shipping label ready');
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

  const handleScheduleReturnPickup = async (ret) => {
    try {
      await updateReturnStatus({
        id: ret._id,
        status: 'pickup_scheduled',
        adminNotes: 'Reverse pickup scheduled from Shipping & Delivery console',
      }).unwrap();
      toast.success('Reverse return pickup scheduled');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to schedule return pickup');
    }
  };

  const handleSaveRules = async (e) => {
    e.preventDefault();
    const parsePins = (txt) =>
      txt
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);

    try {
      await updateSettings({
        defaultShippingFeePaise: Math.round(Number(rules.defaultShippingFeeInr || 0) * 100),
        freeShippingThresholdPaise: Math.round(Number(rules.freeShippingThresholdInr || 0) * 100),
        shippingConfig: {
          serviceablePincodesMode: rules.serviceablePincodesMode,
          allowedPincodes: parsePins(rules.allowedPincodesText),
          blockedPincodes: parsePins(rules.blockedPincodesText),
          defaultEstimatedDaysMin: Number(rules.defaultEstimatedDaysMin) || 3,
          defaultEstimatedDaysMax: Number(rules.defaultEstimatedDaysMax) || 6,
          locationRates: rules.locationRates
            .filter((r) => r.stateOrRegion.trim())
            .map((r) => ({
              stateOrRegion: r.stateOrRegion.trim(),
              feePaise: Math.round(Number(r.feeInr || 0) * 100),
              estimatedDaysMin: Number(r.estimatedDaysMin) || 3,
              estimatedDaysMax: Number(r.estimatedDaysMax) || 6,
            })),
          weightSlabs: rules.weightSlabs.map((w) => ({
            maxGrams: Number(w.maxGrams) || 500,
            feePaise: Math.round(Number(w.feeInr || 0) * 100),
          })),
          codEnabled: Boolean(rules.codEnabled),
          codAdvancePercent: Math.min(100, Math.max(0, Number(rules.codAdvancePercent ?? 20))),
          codMinOrderPaise: Math.round(Number(rules.codMinOrderInr || 0) * 100),
          codMaxOrderPaise: Math.round(Number(rules.codMaxOrderInr || 0) * 100),
          codFeePaise: Math.round(Number(rules.codFeeInr || 0) * 100),
          codExcludedPincodes: parsePins(rules.codExcludedPincodesText),
        },
      }).unwrap();
      toast.success('Shipping & COD rules saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save shipping rules');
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
          <Button variant="secondary" size="sm" onClick={() => setSelectedShipment(row)}>
            <Eye className="h-3.5 w-3.5" />
            Track
          </Button>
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

  const returnColumns = [
    {
      key: 'order',
      header: 'Order',
      render: (r) => <span className="font-semibold">{r.order?.orderNumber || '—'}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (r) => r.user?.name || '—',
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => <span className="capitalize">{r.type || 'return'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant="tan">{String(r.status || '').replace(/_/g, ' ')}</Badge>,
    },
    {
      key: 'actions',
      header: 'Pickup Action',
      render: (r) =>
        ['requested', 'approved'].includes(r.status) ? (
          <Button variant="primary" size="sm" onClick={() => handleScheduleReturnPickup(r)}>
            Schedule Return Pickup
          </Button>
        ) : (
          <span className="text-xs text-espresso-600">{r.reverseAwbCode || 'Processed'}</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Shipping & Delivery — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-espresso-900">
            <Truck className="h-5 w-5 text-leather-600" />
            Shipping &amp; Delivery Management
          </h1>
          <p className="mt-1 text-sm text-espresso-700">
            Manage shipments, tracking sync, labels, return pickups, shipping rates, and COD rules.
          </p>
        </div>

        <Button variant="secondary" isLoading={reconciling} onClick={handleReconcile}>
          <RefreshCw className="h-4 w-4" />
          Sync Delivery Status
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-beige-200">
        <button
          type="button"
          onClick={() => setTab('shipments')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'shipments'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <Truck className="h-4 w-4" />
          Shipments &amp; Tracking
        </button>
        <button
          type="button"
          onClick={() => setTab('returns')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'returns'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <RotateCcw className="h-4 w-4" />
          Return Pickups
        </button>
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'rules'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <Settings className="h-4 w-4" />
          Shipping &amp; COD Rules
        </button>
      </div>

      {tab === 'shipments' && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
            <div className="min-w-[220px] flex-1">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search Order ID, AWB, courier, city, or pincode..."
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-52">
              <SelectDropdown
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={SHIPMENT_STATUS_OPTIONS}
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            data={shipments}
            isLoading={isLoading}
            emptyTitle="No shipments created yet"
            emptyDescription="Create shipments from confirmed orders in the Orders tab."
          />
        </>
      )}

      {tab === 'returns' && (
        <DataTable
          columns={returnColumns}
          data={returnsList}
          isLoading={loadingReturns}
          emptyTitle="No return pickups pending"
          emptyDescription="Approved return requests ready for reverse pickup appear here."
        />
      )}

      {tab === 'rules' && (
        <form onSubmit={handleSaveRules} className="space-y-6">
          {/* Base Shipping & Delivery Window */}
          <div className="space-y-4 rounded-2xl border border-beige-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-espresso-900">
              Shipping Charges, Threshold &amp; Delivery Window
            </h2>
            <div className="grid gap-4 sm:grid-cols-4">
              <Input
                label="Default Shipping Fee (₹)"
                type="number"
                min={0}
                value={rules.defaultShippingFeeInr}
                onChange={(e) => setRules({ ...rules, defaultShippingFeeInr: e.target.value })}
              />
              <Input
                label="Free Shipping Threshold (₹)"
                type="number"
                min={0}
                value={rules.freeShippingThresholdInr}
                onChange={(e) => setRules({ ...rules, freeShippingThresholdInr: e.target.value })}
              />
              <Input
                label="Est. Delivery Min (Days)"
                type="number"
                min={1}
                value={rules.defaultEstimatedDaysMin}
                onChange={(e) => setRules({ ...rules, defaultEstimatedDaysMin: e.target.value })}
              />
              <Input
                label="Est. Delivery Max (Days)"
                type="number"
                min={1}
                value={rules.defaultEstimatedDaysMax}
                onChange={(e) => setRules({ ...rules, defaultEstimatedDaysMax: e.target.value })}
              />
            </div>
          </div>

          {/* Pincode Serviceability */}
          <div className="space-y-4 rounded-2xl border border-beige-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-espresso-900">
              Pincode-Based Delivery Availability
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectDropdown
                label="Serviceability Mode"
                value={rules.serviceablePincodesMode}
                onChange={(e) => setRules({ ...rules, serviceablePincodesMode: e.target.value })}
                options={[
                  { value: 'all', label: 'Pan-India (All Valid Pincodes)' },
                  { value: 'blacklist', label: 'Pan-India Except Blocked Pincodes' },
                  { value: 'whitelist', label: 'Only Whitelisted Pincodes' },
                ]}
              />
              {rules.serviceablePincodesMode === 'blacklist' && (
                <Input
                  label="Blocked Pincodes (Comma-separated)"
                  value={rules.blockedPincodesText}
                  onChange={(e) => setRules({ ...rules, blockedPincodesText: e.target.value })}
                  placeholder="123456, 789012"
                />
              )}
              {rules.serviceablePincodesMode === 'whitelist' && (
                <Input
                  label="Allowed Pincodes (Comma-separated)"
                  value={rules.allowedPincodesText}
                  onChange={(e) => setRules({ ...rules, allowedPincodesText: e.target.value })}
                  placeholder="500033, 400001, 560001"
                />
              )}
            </div>
          </div>

          {/* Location-wise & Weight-based Shipping Charges */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-beige-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-espresso-900">
                    State-Wise Delivery Charges
                  </h2>
                  <p className="text-xs text-espresso-600">
                    Saved in database (<code className="font-mono">delivery_charges</code>) and applied automatically at checkout by customer state.
                  </p>
                </div>
                <Button type="button" variant="secondary" size="sm" onClick={openAddCharge}>
                  <Plus className="h-3.5 w-3.5" />
                  Add State
                </Button>
              </div>

              {chargeFormOpen && (
                <form
                  onSubmit={handleSaveDeliveryCharge}
                  className="grid gap-3 rounded-xl border border-beige-200 bg-[#FAF6F0]/60 p-4 sm:grid-cols-2"
                >
                  <Input
                    label="State Name"
                    value={chargeForm.stateName}
                    onChange={(e) => setChargeForm({ ...chargeForm, stateName: e.target.value })}
                    placeholder="e.g. Telangana"
                    required
                  />
                  <Input
                    label="Delivery Charge (₹)"
                    type="number"
                    min={0}
                    value={chargeForm.chargeInr}
                    onChange={(e) => setChargeForm({ ...chargeForm, chargeInr: e.target.value })}
                    required
                  />
                  <Input
                    label="Free Shipping Above (₹, optional)"
                    type="number"
                    min={0}
                    value={chargeForm.freeAboveInr}
                    onChange={(e) =>
                      setChargeForm({ ...chargeForm, freeAboveInr: e.target.value })
                    }
                    placeholder="Uses default if empty"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Min Days"
                      type="number"
                      min={1}
                      value={chargeForm.estimatedDaysMin}
                      onChange={(e) =>
                        setChargeForm({ ...chargeForm, estimatedDaysMin: e.target.value })
                      }
                    />
                    <Input
                      label="Max Days"
                      type="number"
                      min={1}
                      value={chargeForm.estimatedDaysMax}
                      onChange={(e) =>
                        setChargeForm({ ...chargeForm, estimatedDaysMax: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between sm:col-span-2">
                    <label className="flex items-center gap-2 text-xs text-espresso-800">
                      <input
                        type="checkbox"
                        checked={chargeForm.isActive}
                        onChange={(e) =>
                          setChargeForm({ ...chargeForm, isActive: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-beige-300"
                      />
                      Active
                    </label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setChargeFormOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        isLoading={creatingDeliveryCharge || updatingDeliveryCharge}
                      >
                        {editingChargeId ? 'Update State' : 'Save State'}
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto rounded-xl border border-beige-200">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-beige-200 bg-[#FAF6F0] text-[11px] uppercase tracking-wider text-espresso-600">
                    <tr>
                      <th className="px-3 py-2.5">State</th>
                      <th className="px-3 py-2.5">Charge</th>
                      <th className="px-3 py-2.5">Free Above</th>
                      <th className="px-3 py-2.5">ETA</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-200 bg-white">
                    {loadingDeliveryCharges ? (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-espresso-500">
                          Loading state delivery charges...
                        </td>
                      </tr>
                    ) : deliveryCharges.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-espresso-500">
                          No state delivery charges configured yet.
                        </td>
                      </tr>
                    ) : (
                      deliveryCharges.map((c) => (
                        <tr key={c._id} className="hover:bg-ivory-50">
                          <td className="px-3 py-2.5 font-medium text-espresso-900">
                            {c.stateName}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-espresso-900">
                            ₹{Math.round((c.chargePaise ?? 0) / 100)}
                          </td>
                          <td className="px-3 py-2.5 text-espresso-700">
                            {c.freeAbovePaise != null
                              ? `₹${Math.round(c.freeAbovePaise / 100).toLocaleString('en-IN')}`
                              : 'Default'}
                          </td>
                          <td className="px-3 py-2.5 text-espresso-700">
                            {c.estimatedDaysMin ?? 3}–{c.estimatedDaysMax ?? 6}d
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant={c.isActive !== false ? 'sage' : 'tan'}>
                              {c.isActive !== false ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditCharge(c)}
                                title="Edit"
                                className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDeliveryCharge(c)}
                                title="Delete"
                                className="rounded-lg p-1.5 text-red-600 hover:bg-beige-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-beige-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-espresso-900">
                  Weight-Based Shipping Slabs
                </h2>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setRules((prev) => ({
                      ...prev,
                      weightSlabs: [...prev.weightSlabs, { maxGrams: 1000, feeInr: 129 }],
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slab
                </Button>
              </div>
              {rules.weightSlabs.map((ws, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                  <Input
                    label="Up to Weight (g)"
                    type="number"
                    value={ws.maxGrams}
                    onChange={(e) =>
                      setRules((prev) => ({
                        ...prev,
                        weightSlabs: prev.weightSlabs.map((x, i) =>
                          i === idx ? { ...x, maxGrams: e.target.value } : x
                        ),
                      }))
                    }
                  />
                  <Input
                    label="Shipping Fee (₹)"
                    type="number"
                    value={ws.feeInr}
                    onChange={(e) =>
                      setRules((prev) => ({
                        ...prev,
                        weightSlabs: prev.weightSlabs.map((x, i) =>
                          i === idx ? { ...x, feeInr: e.target.value } : x
                        ),
                      }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setRules((prev) => ({
                        ...prev,
                        weightSlabs: prev.weightSlabs.filter((_, i) => i !== idx),
                      }))
                    }
                    className="mb-1 rounded-lg p-2 text-red-600 hover:bg-beige-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* COD Configuration */}
          <div className="space-y-4 rounded-2xl border border-beige-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-espresso-900">
                Cash on Delivery (COD) Availability
              </h2>
              <label className="flex items-center gap-2 text-xs font-medium text-espresso-900">
                <input
                  type="checkbox"
                  checked={rules.codEnabled}
                  onChange={(e) => setRules({ ...rules, codEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-beige-300"
                />
                Enable COD
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-5">
              <Input
                label="COD Advance (%)"
                type="number"
                min={0}
                max={100}
                value={rules.codAdvancePercent}
                onChange={(e) => setRules({ ...rules, codAdvancePercent: e.target.value })}
              />
              <Input
                label="COD Min Order (₹)"
                type="number"
                min={0}
                value={rules.codMinOrderInr}
                onChange={(e) => setRules({ ...rules, codMinOrderInr: e.target.value })}
              />
              <Input
                label="COD Max Order (₹)"
                type="number"
                min={0}
                value={rules.codMaxOrderInr}
                onChange={(e) => setRules({ ...rules, codMaxOrderInr: e.target.value })}
              />
              <Input
                label="COD Handling Fee (₹)"
                type="number"
                min={0}
                value={rules.codFeeInr}
                onChange={(e) => setRules({ ...rules, codFeeInr: e.target.value })}
              />
              <Input
                label="COD-Excluded Pincodes"
                value={rules.codExcludedPincodesText}
                onChange={(e) => setRules({ ...rules, codExcludedPincodesText: e.target.value })}
                placeholder="Comma-separated"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" isLoading={savingSettings}>
              Save Shipping &amp; COD Rules
            </Button>
          </div>
        </form>
      )}

      {/* Tracking Details Modal */}
      <Dialog
        open={Boolean(selectedShipment)}
        onClose={() => setSelectedShipment(null)}
        title={`Shipment Tracking — ${selectedShipment?.order?.orderNumber || ''}`}
      >
        {selectedShipment && (
          <div className="space-y-3 text-xs">
            <dl className="grid grid-cols-2 gap-2 rounded-xl border border-beige-200 bg-beige-50/50 p-3">
              <div>
                <dt className="text-espresso-600">Courier Partner</dt>
                <dd className="font-semibold text-espresso-900">
                  {selectedShipment.courierName || selectedShipment.provider || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">AWB / Tracking ID</dt>
                <dd className="font-mono font-semibold text-espresso-900">
                  {selectedShipment.awbCode || 'Unassigned'}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Status</dt>
                <dd className="capitalize font-medium text-espresso-900">
                  {String(selectedShipment.status || '').replace(/_/g, ' ')}
                </dd>
              </div>
              <div>
                <dt className="text-espresso-600">Package Weight</dt>
                <dd className="font-medium text-espresso-900">
                  {selectedShipment.weightGrams ? `${selectedShipment.weightGrams} g` : '—'}
                </dd>
              </div>
            </dl>
            {selectedShipment.trackingUrl && (
              <a
                href={selectedShipment.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block font-medium text-leather-600 hover:underline"
              >
                Open Courier Tracking Link →
              </a>
            )}
            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedShipment(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
