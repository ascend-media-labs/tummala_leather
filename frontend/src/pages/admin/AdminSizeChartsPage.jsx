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
  const [rows, setRows] = useState([{ label: 'Standard', values: '30, 24' }]);
  const [measurementNotes, setMeasurementNotes] = useState('');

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
    setRows([{ label: 'Standard', values: '30, 24' }]);
    setMeasurementNotes('');
  };

  const initializeEdit = (chart) => {
    setName(chart.name || '');
    setUnit(chart.unit || 'cm');
    setColumnsInput(
      Array.isArray(chart.columns) && chart.columns.length > 0
        ? chart.columns.join(', ')
        : chart.columns_list || ''
    );
    setRows(
      Array.isArray(chart.rows) && chart.rows.length > 0
        ? chart.rows.map((r) => ({
            label: r.label || '',
            values: Array.isArray(r.values) ? r.values.join(', ') : String(r.values || ''),
          }))
        : [{ label: 'Standard', values: '30, 24' }]
    );
    setMeasurementNotes(chart.measurementNotes || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const parsedRows = rows
      .filter((r) => r.label.trim())
      .map((r) => ({
        label: r.label.trim(),
        values: r.values
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean),
      }));
    const payload = {
      name,
      unit: unit || 'cm',
      columns: columnsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      rows: parsedRows.length ? parsedRows : [{ label: 'Standard', values: ['30', '24'] }],
      measurementNotes: measurementNotes.trim(),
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
    {
      key: 'columns',
      header: 'Columns',
      render: (r) =>
        (Array.isArray(r.columns) && r.columns.length > 0
          ? r.columns.join(', ')
          : r.columns_list) || '—',
    },
    {
      key: 'rows',
      header: 'Sizes',
      render: (r) => (Array.isArray(r.rows) && r.rows.length > 0 ? `${r.rows.length} rows` : '—'),
    },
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
          <div className="space-y-2 rounded-xl border border-beige-200 bg-ivory-50 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-800">
                Size Rows
              </p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setRows((prev) => [...prev, { label: '', values: '' }])}
              >
                <Plus className="h-3.5 w-3.5" /> Add Row
              </Button>
            </div>
            {rows.map((row, idx) => (
              <div key={idx} className="grid items-end gap-2 sm:grid-cols-[1fr_2fr_auto]">
                <Input
                  label="Size Label"
                  placeholder="e.g. Medium"
                  value={row.label}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                    )
                  }
                />
                <Input
                  label="Values (comma separated)"
                  placeholder="e.g. 30, 24, 12"
                  value={row.values}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, values: e.target.value } : item))
                    )
                  }
                />
                <button
                  type="button"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                  disabled={rows.length <= 1}
                  aria-label="Remove row"
                  className="mb-1 rounded-lg p-2 text-pastel-terracotta hover:bg-beige-100 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <Input
            label="Measurement Notes (Optional)"
            placeholder="e.g. Measurements may vary by ±0.5 cm due to handcrafting."
            value={measurementNotes}
            onChange={(e) => setMeasurementNotes(e.target.value)}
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
