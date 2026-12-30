import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useSearchParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Download,
  FileSpreadsheet,
  History,
  Package,
  Plus,
  Search,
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
  useAdjustInventoryMutation,
  useBulkAdjustInventoryMutation,
  useGetAdminInventoryMovementsQuery,
  useGetAdminInventoryQuery,
} from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
}

function formatDate(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const INVENTORY_EXPORT_COLUMNS = [
  { key: 'productName', label: 'Product' },
  { key: 'categoryName', label: 'Category' },
  { key: 'sku', label: 'SKU' },
  { key: 'color', label: 'Color' },
  { key: 'size', label: 'Size' },
  { key: 'stock', label: 'On Hand' },
  { key: 'reservedStock', label: 'Reserved' },
  { key: 'available', label: 'Available' },
  { key: 'lowStockThreshold', label: 'Low Stock Alert' },
  {
    key: 'purchaseCostInr',
    label: 'Purchase Cost (INR)',
    getValue: (r) => ((r.purchaseCostPaise || 0) / 100).toFixed(2),
  },
  {
    key: 'valuationInr',
    label: 'Stock Valuation (INR)',
    getValue: (r) => ((r.stockValuePaise || 0) / 100).toFixed(2),
  },
  { key: 'stockStatus', label: 'Status' },
];

export default function AdminInventoryPage() {
  const { action, id, openPage, back } = useActionPage();
  const [params, setParams] = useSearchParams();
  const stockParam = params.get('stock') || '';
  const [tab, setTab] = useState('stock');
  const [q, setQ] = useState('');

  const [delta, setDelta] = useState(5);
  const [reason, setReason] = useState('Restock');
  const [purchaseCostInr, setPurchaseCostInr] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('');

  const [selectedKeys, setSelectedKeys] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({
    action: 'add',
    quantity: 5,
    reason: 'Bulk restock',
  });

  const [movFilters, setMovFilters] = useState({
    q: '',
    type: '',
    from: '',
    to: '',
  });

  const { data, isLoading } = useGetAdminInventoryQuery({
    stock: stockParam,
    q,
  });
  const { data: movData, isLoading: loadingMovements } = useGetAdminInventoryMovementsQuery(
    movFilters,
    { skip: tab !== 'movements' }
  );

  const [adjustStock, { isLoading: adjusting }] = useAdjustInventoryMutation();
  const [bulkAdjust, { isLoading: bulkAdjusting }] = useBulkAdjustInventoryMutation();

  const inventory = data?.data?.inventory || [];
  const summary = data?.data?.summary || {};
  const movements = movData?.data?.movements || [];

  const target = useMemo(
    () => inventory.find((item) => `${item.productId}:${item.sku}` === id),
    [inventory, id]
  );

  usePageDraft(action, id, target, (rec) => {
    setDelta(5);
    setReason('Restock');
    setPurchaseCostInr(
      rec?.purchaseCostPaise ? String(Math.round(rec.purchaseCostPaise / 100)) : ''
    );
    setLowStockThreshold(
      rec?.lowStockThreshold !== undefined ? String(rec.lowStockThreshold) : '5'
    );
  });

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await adjustStock({
        productId: target.productId,
        sku: target.sku,
        delta: Number(delta || 0),
        reason,
        purchaseCostInr: purchaseCostInr === '' ? undefined : Number(purchaseCostInr),
        lowStockThreshold: lowStockThreshold === '' ? undefined : Number(lowStockThreshold),
      }).unwrap();
      toast.success('Inventory updated');
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to adjust stock');
    }
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    const items = selectedKeys.map((k) => {
      const [productId, sku] = k.split(':');
      return { productId, sku };
    });
    try {
      await bulkAdjust({
        items,
        action: bulkForm.action,
        quantity: Number(bulkForm.quantity),
        reason: bulkForm.reason,
      }).unwrap();
      toast.success(`Updated ${items.length} SKU(s)`);
      setSelectedKeys([]);
      setBulkOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Bulk update failed');
    }
  };

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedKeys(inventory.map((r) => `${r.productId}:${r.sku}`));
    } else {
      setSelectedKeys([]);
    }
  };

  const toggleSelectOne = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const columns = [
    {
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label="Select all SKUs"
          checked={inventory.length > 0 && selectedKeys.length === inventory.length}
          onChange={(e) => toggleSelectAll(e.target.checked)}
          className="h-4 w-4 rounded border-beige-300"
        />
      ),
      render: (r) => {
        const k = `${r.productId}:${r.sku}`;
        return (
          <input
            type="checkbox"
            aria-label={`Select ${r.sku}`}
            checked={selectedKeys.includes(k)}
            onChange={() => toggleSelectOne(k)}
            className="h-4 w-4 rounded border-beige-300"
          />
        );
      },
    },
    {
      key: 'productName',
      header: 'Product',
      render: (r) => (
        <div>
          <p className="font-semibold text-espresso-900">{r.productName}</p>
          <p className="text-xs text-espresso-600">
            {r.categoryName} • {r.color} / {r.size}
          </p>
        </div>
      ),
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
        <div className="flex items-center gap-1.5">
          <Badge
            variant={
              r.stockStatus === 'out_of_stock'
                ? 'danger'
                : r.stockStatus === 'low_stock'
                ? 'tan'
                : 'sage'
            }
          >
            {r.available}
          </Badge>
          {r.stockStatus === 'out_of_stock' && (
            <span className="text-[11px] font-semibold text-red-700">Out</span>
          )}
          {r.stockStatus === 'low_stock' && (
            <span className="text-[11px] font-semibold text-amber-700">Low</span>
          )}
        </div>
      ),
    },
    {
      key: 'valuation',
      header: 'Cost / Valuation',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-espresso-900">{formatInr(r.stockValuePaise)}</p>
          <p className="text-espresso-600">Cost: {formatInr(r.purchaseCostPaise)}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Adjust',
      render: (r) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => openPage('edit', `${r.productId}:${r.sku}`)}
        >
          <Plus className="h-3.5 w-3.5" />
          Adjust
        </Button>
      ),
    },
  ];

  const movementColumns = [
    {
      key: 'createdAt',
      header: 'Date',
      render: (m) => <span className="text-xs text-espresso-700">{formatDate(m.createdAt)}</span>,
    },
    {
      key: 'product',
      header: 'Product / SKU',
      render: (m) => (
        <div>
          <p className="font-medium text-espresso-900">{m.product?.name || '—'}</p>
          <p className="font-mono text-xs text-espresso-600">{m.variantSku}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Movement',
      render: (m) => {
        const d = m.quantityDelta ?? m.delta ?? 0;
        const isIn = d > 0;
        return (
          <div className="flex items-center gap-1.5 text-xs">
            {isIn ? (
              <ArrowUpCircle className="h-4 w-4 text-emerald-700" />
            ) : (
              <ArrowDownCircle className="h-4 w-4 text-red-700" />
            )}
            <span className="capitalize">{m.type || (isIn ? 'restock' : 'adjustment')}</span>
          </div>
        );
      },
    },
    {
      key: 'delta',
      header: 'Qty Change',
      render: (m) => {
        const d = m.quantityDelta ?? m.delta ?? 0;
        return (
          <span className={`font-semibold ${d > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            {d > 0 ? `+${d}` : d}
          </span>
        );
      },
    },
    {
      key: 'stockChange',
      header: 'Stock (Prev → New)',
      render: (m) => (
        <span className="text-xs text-espresso-800">
          {m.previousStock ?? '—'} → {m.newStock ?? '—'}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (m) => <span className="text-xs text-espresso-700">{m.reason || '—'}</span>,
    },
  ];

  if (action === 'edit' && !target) return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'edit')
    return (
      <ActionPage
        onBack={back}
        title={`Adjust Stock — ${target?.sku}`}
        description={`${target?.productName} (${target?.color} / ${target?.size}) • Reserved: ${target?.reservedStock}`}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Quantity Delta (negative to deduct)"
              type="number"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
            />
            <Input
              label="Reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            <Input
              label="Purchase Cost per Unit (₹)"
              type="number"
              min={0}
              value={purchaseCostInr}
              onChange={(e) => setPurchaseCostInr(e.target.value)}
              placeholder="Optional"
            />
            <Input
              label="Low Stock Alert Threshold"
              type="number"
              min={0}
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
            />
          </div>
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
    <div className="space-y-5">
      <SeoHead title="Inventory — Tummala Admin" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Inventory Management</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Centralized stock levels, reserved units, valuation, and stock-in/stock-out audit trail.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              tab === 'movements'
                ? exportToCsv('tummala-inventory-movements.csv', movements)
                : exportToCsv('tummala-inventory-report.csv', inventory, INVENTORY_EXPORT_COLUMNS)
            }
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          {tab === 'stock' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToExcel('tummala-inventory-report.xls', inventory, INVENTORY_EXPORT_COLUMNS)
              }
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
          )}
        </div>
      </div>

      {/* Valuation & Stock Alert Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Available / On Hand</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {summary.totalAvailable ?? 0}{' '}
            <span className="text-xs font-normal text-espresso-600">
              / {summary.totalOnHand ?? 0}
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Reserved Stock</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {summary.totalReserved ?? 0}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('stock');
            setParams(stockParam === 'low' ? {} : { stock: 'low' });
          }}
          className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-left transition hover:bg-amber-50"
        >
          <p className="flex items-center gap-1 text-xs uppercase tracking-wider text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" />
            Low-Stock Alerts
          </p>
          <p className="mt-1 text-xl font-semibold text-amber-900">
            {summary.lowStockCount ?? 0}
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('stock');
            setParams(stockParam === 'out' ? {} : { stock: 'out' });
          }}
          className="rounded-2xl border border-red-200 bg-red-50/60 p-4 text-left transition hover:bg-red-50"
        >
          <p className="text-xs uppercase tracking-wider text-red-800">Out-of-Stock SKUs</p>
          <p className="mt-1 text-xl font-semibold text-red-900">
            {summary.outOfStockCount ?? 0}
          </p>
        </button>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <p className="text-xs uppercase tracking-wider text-espresso-600">Total Valuation (Cost)</p>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {formatInr(summary.totalValuationPaise ?? 0)}
          </p>
          <p className="text-[11px] text-espresso-600">
            Retail: {formatInr(summary.totalRetailValuePaise ?? 0)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-beige-200">
        <button
          type="button"
          onClick={() => setTab('stock')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'stock'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <Package className="h-4 w-4" />
          Stock Levels
        </button>
        <button
          type="button"
          onClick={() => setTab('movements')}
          className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium ${
            tab === 'movements'
              ? 'border-espresso-900 text-espresso-900'
              : 'border-transparent text-espresso-600 hover:text-espresso-900'
          }`}
        >
          <History className="h-4 w-4" />
          Stock-In / Stock-Out History
        </button>
      </div>

      {tab === 'stock' ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
            <div className="min-w-[220px] flex-1">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search product name, SKU, color, or size..."
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-48">
              <SelectDropdown
                value={stockParam}
                onChange={(e) => setParams(e.target.value ? { stock: e.target.value } : {})}
                options={[
                  { value: '', label: 'All Stock Levels' },
                  { value: 'low', label: 'Low Stock Alerts' },
                  { value: 'out', label: 'Out of Stock Alerts' },
                ]}
              />
            </div>
          </div>

          {selectedKeys.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-espresso-300 bg-beige-100 p-3 text-sm">
              <span className="font-semibold text-espresso-900">
                {selectedKeys.length} SKU(s) selected
              </span>
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={() => setBulkOpen(true)}>
                  Bulk Stock Update
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setSelectedKeys([])}>
                  Clear
                </Button>
              </div>
            </div>
          )}

          <DataTable
            columns={columns}
            data={inventory}
            isLoading={isLoading}
            emptyTitle="No inventory SKUs"
          />
        </>
      ) : (
        <>
          <div className="grid gap-3 rounded-xl border border-beige-200 bg-white p-3 sm:grid-cols-4">
            <Input
              value={movFilters.q}
              onChange={(e) => setMovFilters({ ...movFilters, q: e.target.value })}
              placeholder="Search SKU, product, reason..."
              leftIcon={<Search className="h-4 w-4" />}
            />
            <SelectDropdown
              value={movFilters.type}
              onChange={(e) => setMovFilters({ ...movFilters, type: e.target.value })}
              options={[
                { value: '', label: 'All Movement Types' },
                { value: 'restock', label: 'Restock (Stock-In)' },
                { value: 'sale', label: 'Sale (Stock-Out)' },
                { value: 'return', label: 'Return (Restored)' },
                { value: 'adjustment', label: 'Manual Adjustment' },
                { value: 'reservation', label: 'Reservation' },
                { value: 'release', label: 'Release' },
              ]}
            />
            <Input
              type="date"
              value={movFilters.from}
              onChange={(e) => setMovFilters({ ...movFilters, from: e.target.value })}
            />
            <Input
              type="date"
              value={movFilters.to}
              onChange={(e) => setMovFilters({ ...movFilters, to: e.target.value })}
            />
          </div>

          <DataTable
            columns={movementColumns}
            data={movements}
            isLoading={loadingMovements}
            emptyTitle="No inventory movements recorded"
          />
        </>
      )}

      {/* Bulk Stock Update Modal */}
      <Dialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title={`Bulk Stock Update (${selectedKeys.length} SKUs)`}
      >
        <form onSubmit={handleBulkSubmit} className="space-y-3">
          <SelectDropdown
            label="Action"
            value={bulkForm.action}
            onChange={(e) => setBulkForm({ ...bulkForm, action: e.target.value })}
            options={[
              { value: 'add', label: 'Add Stock (+)' },
              { value: 'subtract', label: 'Subtract Stock (-)' },
              { value: 'set', label: 'Set Exact On-Hand Stock' },
            ]}
          />
          <Input
            label="Quantity"
            type="number"
            min={0}
            value={bulkForm.quantity}
            onChange={(e) => setBulkForm({ ...bulkForm, quantity: e.target.value })}
            required
          />
          <Input
            label="Reason"
            value={bulkForm.reason}
            onChange={(e) => setBulkForm({ ...bulkForm, reason: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={bulkAdjusting}>
              Apply Bulk Update
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
