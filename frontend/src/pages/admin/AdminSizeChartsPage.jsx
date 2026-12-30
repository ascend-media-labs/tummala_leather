import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, DataTable, Dialog, Input } from '../../components/common/index.js';
import {
  useCreateAdminSizeChartMutation,
  useDeleteAdminSizeChartMutation,
  useGetAdminSizeChartsQuery,
  useUpdateAdminSizeChartMutation,
} from '../../features/admin/adminApi.js';

export default function AdminSizeChartsPage() {
  const { action, id, openPage, back } = useActionPage();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('cm');
  const [columnsInput, setColumnsInput] = useState('Size, Width, Height');

  const { data, isLoading } = useGetAdminSizeChartsQuery();
  const [createChart, { isLoading: creating }] = useCreateAdminSizeChartMutation();
  const [updateChart, { isLoading: updating }] = useUpdateAdminSizeChartMutation();
  const [deleteChart, { isLoading: deleting }] = useDeleteAdminSizeChartMutation();

  const sizeCharts = data?.data?.sizeCharts || [];

  const editing = action === 'edit' ? sizeCharts.find((item) => String(item._id) === id) : null;
  const initializeCreate = () => {
    setName('');
    setUnit('cm');
    setColumnsInput('Size, Width, Height');
  };

  const initializeEdit = (chart) => {
    setName(chart.name || '');
    setUnit(chart.unit || 'cm');
    setColumnsInput((chart.columns || []).join(', '));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      name,
      unit: unit || 'cm',
      columns: columnsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      rows: editing?.rows || [{ label: 'Standard', values: ['30', '24'] }],
    };
    try {
      if (editing) {
        await updateChart({ id: editing._id, ...payload }).unwrap();
        toast.success('Size chart updated');
      } else {
        await createChart(payload).unwrap();
        toast.success('Size chart created');
      }
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save size chart');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteChart(deleteTarget._id).unwrap();
      toast.success('Size chart deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to delete size chart');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Chart Name',
      render: (r) => <span className="font-semibold">{r.name}</span>,
    },
    { key: 'unit', header: 'Unit' },
    { key: 'columns', header: 'Columns', render: (r) => (r.columns || []).join(', ') },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openPage('edit', r._id)}
            aria-label={`Edit ${r.name}`}
            className="rounded-lg p-1.5 text-espresso-800 hover:bg-beige-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            aria-label={`Delete ${r.name}`}
            className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  usePageDraft(action, id, editing, (record) =>
    record ? initializeEdit(record) : initializeCreate()
  );
  if (action === 'edit' && !editing) return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'add' || action === 'edit')
    return (
      <ActionPage onBack={back} title={editing ? 'Edit Size Chart' : 'Create Size Chart'}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} required />
          <Input
            label="Columns (comma separated)"
            value={columnsInput}
            onChange={(e) => setColumnsInput(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => back()}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating || updating}>
              {editing ? 'Save Changes' : 'Save'}
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-6">
      <SeoHead title="Size Charts — Tummala Admin" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-espresso-900">Size Charts</h1>
        <Button variant="primary" size="sm" onClick={() => openPage('add')}>
          <Plus className="h-4 w-4" />
          Add Size Chart
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={sizeCharts}
        isLoading={isLoading}
        emptyTitle="No size charts"
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Delete"
        description={`Delete size chart "${deleteTarget?.name}"?`}
      >
        <div className="flex justify-end gap-2 pt-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={deleting} onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
