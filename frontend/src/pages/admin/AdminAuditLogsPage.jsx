import { Download } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable } from '../../components/common/index.js';
import { useGetAdminAuditLogsQuery } from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

export default function AdminAuditLogsPage() {
  const { data, isLoading } = useGetAdminAuditLogsQuery();
  const logs = data?.data?.logs || [];

  const columns = [
    { key: 'action', header: 'Action', render: (r) => <Badge variant="espresso">{r.action}</Badge> },
    { key: 'entity', header: 'Entity', render: (r) => `${r.entityType} (${r.entityId || '—'})` },
    { key: 'actor', header: 'Actor', render: (r) => r.actor?.email || r.actorRole || 'System' },
    { key: 'ipAddress', header: 'IP' },
    { key: 'createdAt', header: 'Timestamp', render: (r) => new Date(r.createdAt).toLocaleString('en-IN') },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Audit Logs — Tummala Admin" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-espresso-900">Audit Logs</h1>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => exportToCsv('tummala-audit-logs.csv', logs)}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <DataTable columns={columns} data={logs} isLoading={isLoading} emptyTitle="No audit events recorded" />
    </div>
  );
}
