import ActionPage, {
  useActionPage,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Input, Pagination } from '../../components/common/index.js';
import {
  useGetAdminCustomerDetailQuery,
  useGetAdminCustomersQuery,
} from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

function CustomerOrdersPage({ customerId, onClose }) {
  const { data, isLoading } = useGetAdminCustomerDetailQuery(customerId, { skip: !customerId });
  const customer = data?.data?.customer;
  if (!isLoading && !customer) return <RecordUnavailable back={onClose} />;
  const orders = data?.data?.orders || [];

  return (
    <ActionPage onBack={onClose} title={customer?.name || 'Customer'}>
      {isLoading ? (
        <p className="text-sm text-espresso-700">Loading customer history...</p>
      ) : (
        <div className="space-y-4 text-xs">
          <div>
            <p className="font-semibold text-espresso-900">{customer?.email}</p>
            <p className="text-espresso-700">{customer?.phone || 'No phone'}</p>
          </div>
          <div className="border-t border-beige-200 pt-3">
            <p className="mb-2 font-semibold uppercase tracking-wider text-espresso-700">
              Orders ({orders.length})
            </p>
            <ul className="space-y-2">
              {orders.map((o) => (
                <li
                  key={o._id}
                  className="flex justify-between rounded-xl border border-beige-200 p-3"
                >
                  <span>{o.orderNumber}</span>
                  <Badge variant="tan">{o.status}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </ActionPage>
  );
}

export default function AdminCustomersPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { action, id, openPage, back } = useActionPage();

  const { data, isLoading } = useGetAdminCustomersQuery({ q, page });
  const customers = data?.data?.customers || [];
  const pagination = data?.data?.pagination || { page: 1, totalPages: 1 };

  const columns = [
    { key: 'name', header: 'Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Mobile', render: (r) => r.phone || '—' },
    {
      key: 'verified',
      header: 'Verified',
      render: (r) => (
        <Badge variant={r.isEmailVerified ? 'sage' : 'default'}>
          {r.isEmailVerified ? 'Yes' : 'Pending'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'History',
      render: (r) => (
        <Button variant="secondary" size="sm" onClick={() => openPage('view', r._id)}>
          View Orders
        </Button>
      ),
    },
  ];

  if (action === 'view' && id) return <CustomerOrdersPage customerId={id} onClose={back} />;
  return (
    <div className="space-y-6">
      <SeoHead title="Customers — Tummala Admin" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-espresso-900">Customers</h1>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            exportToCsv('tummala-customers.csv', customers, [
              { key: 'name', label: 'Name' },
              { key: 'email', label: 'Email' },
              { key: 'phone', label: 'Phone' },
            ])
          }
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="w-64">
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, phone..."
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <DataTable
        columns={columns}
        data={customers}
        isLoading={isLoading}
        emptyTitle="No customers yet"
      />
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
