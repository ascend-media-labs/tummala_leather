import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, DataTable, Dialog, Input } from '../../components/common/index.js';
import {
  useCreateAdminSizeChartMutation,
  useDeleteAdminSizeChartMutation,
  useGetAdminSizeChartsQuery,
} from '../../features/admin/adminApi.js';

export default function AdminSizeChartsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [columnsInput, setColumnsInput] = useState('Size, Width, Height');

  const { data, isLoading } = useGetAdminSizeChartsQuery();
  const [createChart, { isLoading: creating }] = useCreateAdminSizeChartMutation();
  const [deleteChart] = useDeleteAdminSizeChartMutation();

  const sizeCharts = data?.data?.sizeCharts || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createChart({
        name,
        unit: 'cm',
        columns: columnsInput.split(',').map((s) => s.trim()).filter(Boolean),
        rows: [{ label: 'Standard', values: ['30', '24'] }],
      }).unwrap();
      toast.success('Size chart created');
      setName('');
      setModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create size chart');
    }
  };

  const columns = [
    { key: 'name', header: 'Chart Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'unit', header: 'Unit' },
    { key: 'columns', header: 'Columns', render: (r) => (r.columns || []).join(', ') },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={() => deleteChart(r._id)}
          aria-label={`Delete ${r.name}`}
          className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Size Charts — Tummala Admin" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-espresso-900">Size Charts</h1>
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Size Chart
        </Button>
      </div>

      <DataTable columns={columns} data={sizeCharts} isLoading={isLoading} emptyTitle="No size charts" />

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} title="Create Size Chart">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Columns (comma separated)" value={columnsInput} onChange={(e) => setColumnsInput(e.target.value)} required />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={creating}>Save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
