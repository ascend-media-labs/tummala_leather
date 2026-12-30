import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Input } from '../../components/common/index.js';
import {
  useAdjustInventoryMutation,
  useGetAdminInventoryQuery,
} from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

export default function AdminInventoryPage() {
  const { action, id, openPage, back } = useActionPage();
  const [delta, setDelta] = useState(5);
  const [reason, setReason] = useState('Restock');

  const [params] = useSearchParams();
  const filtered = params.get('stock') === 'low';
  const { data, isLoading } = useGetAdminInventoryQuery(filtered);
  const [adjustStock, { isLoading: adjusting }] = useAdjustInventoryMutation();

  const inventory = data?.data?.inventory || [];

  const target = inventory.find((item) => item.productId + ':' + item.sku === id);
  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await adjustStock({
        productId: target.productId,
        sku: target.sku,
        delta: Number(delta),
        reason,
      }).unwrap();
      toast.success('Inventory updated');
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to adjust stock');
    }
  };

  const columns = [
    {
      key: 'productName',
      header: 'Product',
      render: (r) => <span className="font-semibold">{r.productName}</span>,
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (r) => <span className="font-mono text-xs">{r.sku}</span>,
    },
    { key: 'stock', header: 'On Hand' },
    { key: 'reservedStock', header: 'Reserved' },
    {
      key: 'available',
      header: 'Available',
      render: (r) => (
        <Badge variant={r.available <= r.lowStockThreshold ? 'danger' : 'sage'}>
          {r.available}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Adjust',
      render: (r) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => openPage('edit', r.productId + ':' + r.sku)}
        >
          <Plus className="h-3.5 w-3.5" />
          Adjust
        </Button>
      ),
    },
  ];

  usePageDraft(action, id, target, () => {
    setDelta(5);
    setReason('Restock');
  });
  if (action === 'edit' && !target) return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'edit')
    return (
      <ActionPage onBack={back} title={`Adjust Stock — ${target?.sku}`}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <Input
            label="Quantity Delta (use negative to deduct)"
            type="number"
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
          />
          <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => back()}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={adjusting}>
              Save Adjustment
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-6">
      <SeoHead title="Inventory — Tummala Admin" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-espresso-900">Inventory Management</h1>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => exportToCsv('tummala-inventory.csv', inventory)}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {filtered && (
        <div className="flex items-center gap-4 text-sm">
          <strong>Low-stock SKUs</strong>
          <Link to="/admin/inventory" className="underline">
            Clear filter
          </Link>
        </div>
      )}
      <DataTable
        columns={columns}
        data={inventory}
        isLoading={isLoading}
        emptyTitle="No inventory SKUs"
      />
    </div>
  );
}
