import { useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import { useGetAdminAuditLogsQuery } from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

export default function AdminAuditLogsPage() {
  const [filters, setFilters] = useState({ q: '', entityType: '', from: '', to: '' });
  const [selectedLog, setSelectedLog] = useState(null);

  const { data, isLoading } = useGetAdminAuditLogsQuery(filters);
  const logs = data?.data?.logs || [];

  const columns = [
    {
      key: 'action',
      header: 'Action',
      render: (r) => <Badge variant="espresso">{r.action}</Badge>,
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (r) => `${r.entityType} (${r.entityId || '—'})`,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-espresso-900">{r.actor?.email || 'System'}</p>
          <p className="text-espresso-600">{r.actorRole || '—'}</p>
        </div>
      ),
    },
    { key: 'ipAddress', header: 'IP' },
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (r) => new Date(r.createdAt).toLocaleString('en-IN'),
    },
    {
      key: 'details',
      header: 'Diff',
      render: (r) => (
        <Button variant="secondary" size="sm" onClick={() => setSelectedLog(r)}>
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SeoHead title="Audit Logs — Tummala Admin" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Admin Activity Audit Logs</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Track price changes, stock adjustments, order updates, refunds, and role changes.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToCsv('tummala-audit-logs.csv', logs)}
            disabled={!logs.length}
          >
            <Download className="h-4 w-4" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToExcel('tummala-audit-logs.xls', logs)}
            disabled={!logs.length}
          >
            Excel
          </Button>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-beige-200 bg-white p-3 sm:grid-cols-4">
        <Input
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          placeholder="Search action, actor, entity ID..."
          leftIcon={<Search className="h-4 w-4" />}
        />
        <SelectDropdown
          value={filters.entityType}
          onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
          options={[
            { value: '', label: 'All Entities' },
            { value: 'Product', label: 'Products & Prices' },
            { value: 'Inventory', label: 'Stock Adjustments' },
            { value: 'Order', label: 'Orders' },
            { value: 'Refund', label: 'Refunds' },
            { value: 'ReturnRequest', label: 'Returns' },
            { value: 'User', label: 'Customers & Staff' },
            { value: 'SiteSettings', label: 'Settings & Roles' },
          ]}
        />
        <Input
          type="date"
          value={filters.from}
          onChange={(e) => setFilters({ ...filters, from: e.target.value })}
        />
        <Input
          type="date"
          value={filters.to}
          onChange={(e) => setFilters({ ...filters, to: e.target.value })}
        />
      </div>

      <DataTable
        columns={columns}
        data={logs}
        isLoading={isLoading}
        emptyTitle="No audit events recorded"
      />

      <Dialog
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event — ${selectedLog?.action || ''}`}
      >
        {selectedLog && (
          <div className="space-y-3 text-xs">
            <p className="text-espresso-700">
              <strong>Entity:</strong> {selectedLog.entityType} ({selectedLog.entityId || '—'}) •{' '}
              <strong>Actor:</strong> {selectedLog.actor?.email || selectedLog.actorRole || 'System'}
            </p>
            {selectedLog.before && (
              <div>
                <p className="mb-1 font-semibold text-espresso-800">Before:</p>
                <pre className="max-h-36 overflow-auto rounded-lg bg-beige-50 p-2 text-[11px]">
                  {JSON.stringify(selectedLog.before, null, 2)}
                </pre>
              </div>
            )}
            {selectedLog.after && (
              <div>
                <p className="mb-1 font-semibold text-espresso-800">After:</p>
                <pre className="max-h-36 overflow-auto rounded-lg bg-beige-50 p-2 text-[11px]">
                  {JSON.stringify(selectedLog.after, null, 2)}
                </pre>
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setSelectedLog(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
