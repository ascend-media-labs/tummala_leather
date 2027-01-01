import { useMemo, useState } from 'react';
import { MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Input, SelectDropdown } from '../../components/common/index.js';
import {
  useCreateDeliveryChargeMutation,
  useDeleteDeliveryChargeMutation,
  useGetDeliveryChargesQuery,
  useUpdateDeliveryChargeMutation,
} from '../../features/admin/adminApi.js';

export default function AdminDeliveryChargesPage() {
  const { data, isLoading } = useGetDeliveryChargesQuery();
  const [createDeliveryCharge, { isLoading: creating }] = useCreateDeliveryChargeMutation();
  const [updateDeliveryCharge, { isLoading: updating }] = useUpdateDeliveryChargeMutation();
  const [deleteDeliveryCharge] = useDeleteDeliveryChargeMutation();

  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    stateName: '',
    chargeMode: 'flat',
    chargeInr: 99,
    baseWeightGrams: 500,
    extraPerKgInr: 0,
    freeAboveInr: '',
    estimatedDaysMin: 3,
    estimatedDaysMax: 6,
    isActive: true,
  });

  const charges = data?.data?.charges || [];
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return charges;
    return charges.filter((c) => String(c.stateName || '').toLowerCase().includes(term));
  }, [charges, q]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      stateName: '',
      chargeMode: 'flat',
      chargeInr: 99,
      baseWeightGrams: 500,
      extraPerKgInr: 0,
      freeAboveInr: '',
      estimatedDaysMin: 3,
      estimatedDaysMax: 6,
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c._id);
    setForm({
      stateName: c.stateName || '',
      chargeMode: c.chargeMode === 'weight' ? 'weight' : 'flat',
      chargeInr: Math.round((c.chargePaise ?? 9900) / 100),
      baseWeightGrams: c.baseWeightGrams ?? 500,
      extraPerKgInr: Math.round((c.extraPerKgPaise ?? 0) / 100),
      freeAboveInr:
        c.freeAbovePaise !== null && c.freeAbovePaise !== undefined
          ? Math.round(c.freeAbovePaise / 100)
          : '',
      estimatedDaysMin: c.estimatedDaysMin ?? 3,
      estimatedDaysMax: c.estimatedDaysMax ?? 6,
      isActive: c.isActive !== false,
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.stateName.trim()) {
      toast.error('State name is required');
      return;
    }
    try {
      const payload = {
        stateName: form.stateName.trim(),
        chargeMode: form.chargeMode,
        chargeInr: Number(form.chargeInr || 0),
        baseWeightGrams: Number(form.baseWeightGrams || 500),
        extraPerKgInr: form.chargeMode === 'weight' ? Number(form.extraPerKgInr || 0) : 0,
        freeAboveInr: form.freeAboveInr === '' ? null : Number(form.freeAboveInr),
        estimatedDaysMin: Number(form.estimatedDaysMin || 3),
        estimatedDaysMax: Number(form.estimatedDaysMax || 6),
        isActive: Boolean(form.isActive),
      };
      if (editingId) {
        await updateDeliveryCharge({ id: editingId, ...payload }).unwrap();
        toast.success('State delivery charge updated');
      } else {
        await createDeliveryCharge(payload).unwrap();
        toast.success('State delivery charge added');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save delivery charge');
    }
  };

  const handleToggleActive = async (c) => {
    try {
      await updateDeliveryCharge({ id: c._id, isActive: c.isActive === false }).unwrap();
      toast.success(
        `${c.stateName} ${c.isActive === false ? 'activated' : 'deactivated'}`
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update status');
    }
  };

  const handleDelete = async (c) => {
    try {
      await deleteDeliveryCharge(c._id).unwrap();
      toast.success(`Removed delivery charge for ${c.stateName}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to delete delivery charge');
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Delivery Charges — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">
            State-Wise Delivery Charges
          </h1>
          <p className="mt-1 text-sm text-espresso-700">
            Manage delivery fees, free-shipping thresholds, and estimated delivery windows per
            state.
          </p>
        </div>
        <Button variant="editorial" size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add State Charge
        </Button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="grid gap-4 rounded-2xl border border-beige-200 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-3"
        >
          <Input
            label="State Name"
            value={form.stateName}
            onChange={(e) => setForm({ ...form, stateName: e.target.value })}
            placeholder="e.g. Telangana"
            required
          />
          <SelectDropdown
            label="Charge Type"
            value={form.chargeMode}
            onChange={(e) => setForm({ ...form, chargeMode: e.target.value })}
            options={[
              { value: 'flat', label: 'Fixed State Rate' },
              { value: 'weight', label: 'According to Weight (Per Kg)' },
            ]}
          />
          <Input
            label={form.chargeMode === 'weight' ? 'Base Charge (₹)' : 'Delivery Charge (₹)'}
            type="number"
            min={0}
            value={form.chargeInr}
            onChange={(e) => setForm({ ...form, chargeInr: e.target.value })}
            required
          />
          {form.chargeMode === 'weight' && (
            <>
              <Input
                label="Base Weight Included (grams)"
                type="number"
                min={100}
                value={form.baseWeightGrams}
                onChange={(e) => setForm({ ...form, baseWeightGrams: e.target.value })}
              />
              <Input
                label="Extra Charge per Kg (₹)"
                type="number"
                min={0}
                value={form.extraPerKgInr}
                onChange={(e) => setForm({ ...form, extraPerKgInr: e.target.value })}
              />
            </>
          )}
          <Input
            label="Free Shipping Above (₹, optional)"
            type="number"
            min={0}
            value={form.freeAboveInr}
            onChange={(e) => setForm({ ...form, freeAboveInr: e.target.value })}
            placeholder="Uses store default if empty"
          />
          <Input
            label="Min Delivery Days"
            type="number"
            min={1}
            value={form.estimatedDaysMin}
            onChange={(e) => setForm({ ...form, estimatedDaysMin: e.target.value })}
          />
          <Input
            label="Max Delivery Days"
            type="number"
            min={1}
            value={form.estimatedDaysMax}
            onChange={(e) => setForm({ ...form, estimatedDaysMax: e.target.value })}
          />
          <div className="flex items-end justify-between gap-3">
            <label className="mb-2 flex items-center gap-2 text-xs font-medium text-espresso-800">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-beige-300"
              />
              Active
            </label>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={creating || updating}>
                {editingId ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
        <div className="min-w-[240px] flex-1">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by state name..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <span className="text-xs font-medium text-espresso-600">
          {filtered.length} state{filtered.length === 1 ? '' : 's'} configured
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-beige-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-beige-200 bg-[#FAF6F0] text-xs uppercase tracking-wider text-espresso-600">
            <tr>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3">Charge Type</th>
              <th className="px-4 py-3">Delivery Charge</th>
              <th className="px-4 py-3">Free Shipping Above</th>
              <th className="px-4 py-3">Estimated Delivery</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige-200">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-espresso-500">
                  Loading delivery charges...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-espresso-500">
                  No state delivery charges found.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c._id} className="hover:bg-ivory-50">
                  <td className="px-4 py-3 font-medium text-espresso-900">
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-leather-600" />
                      {c.stateName}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-espresso-700">
                    {c.chargeMode === 'weight' ? (
                      <Badge variant="tan">
                        Weight ({c.baseWeightGrams ?? 500}g + ₹{Math.round((c.extraPerKgPaise ?? 0) / 100)}/kg)
                      </Badge>
                    ) : (
                      <Badge variant="ivory">Fixed Rate</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-espresso-900">
                    ₹{Math.round((c.chargePaise ?? 0) / 100)}
                  </td>
                  <td className="px-4 py-3 text-espresso-700">
                    {c.freeAbovePaise != null
                      ? `₹${Math.round(c.freeAbovePaise / 100).toLocaleString('en-IN')}`
                      : 'Store Default'}
                  </td>
                  <td className="px-4 py-3 text-espresso-700">
                    {c.estimatedDaysMin ?? 3}–{c.estimatedDaysMax ?? 6} business days
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(c)}
                      title="Click to toggle status"
                    >
                      <Badge variant={c.isActive !== false ? 'sage' : 'tan'}>
                        {c.isActive !== false ? 'Active' : 'Inactive'}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        title="Edit"
                        className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        title="Delete"
                        className="rounded-lg p-1.5 text-red-600 hover:bg-beige-100"
                      >
                        <Trash2 className="h-4 w-4" />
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
  );
}
