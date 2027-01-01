import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, Card, Input } from '../../components/common/index.js';
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from '../../features/admin/adminApi.js';

export default function AdminSettingsPage() {
  const { data } = useGetAdminSettingsQuery();
  const [updateSettings, { isLoading: saving }] = useUpdateAdminSettingsMutation();

  const [form, setForm] = useState({
    brandName: 'Tummala Group',
    supportEmail: '',
    whatsappNumber: '',
    instagramHandle: 'tummalagroup',
    gstNumber: '',
    pickupLocation: 'Primary',
    pickupPincode: '500033',
    returnWindowDays: 7,
    codEnabled: true,
    codAdvancePercent: 20,
    codMinOrderInr: 0,
    codMaxOrderInr: 15000,
    codFeeInr: 0,
    codExcludedPincodesText: '',
  });

  useEffect(() => {
    const s = data?.data?.settings;
    if (s) {
      const cfg = s.shippingConfig || {};
      setForm({
        brandName: s.brandName || 'Tummala Group',
        supportEmail: s.supportEmail || '',
        whatsappNumber: s.whatsappNumber || '',
        instagramHandle: s.instagramHandle || 'tummalagroup',
        gstNumber: s.gstNumber || '',
        pickupLocation: s.pickupLocation || 'Primary',
        pickupPincode: s.pickupPincode || '500033',
        returnWindowDays: s.returnWindowDays ?? 7,
        codEnabled: cfg.codEnabled !== false,
        codAdvancePercent: cfg.codAdvancePercent ?? 20,
        codMinOrderInr: Math.round((cfg.codMinOrderPaise ?? 0) / 100),
        codMaxOrderInr: Math.round((cfg.codMaxOrderPaise ?? 1500000) / 100),
        codFeeInr: Math.round((cfg.codFeePaise ?? 0) / 100),
        codExcludedPincodesText: (cfg.codExcludedPincodes || []).join(', '),
      });
    }
  }, [data]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const existingCfg = data?.data?.settings?.shippingConfig || {};
      const parsedExcluded = String(form.codExcludedPincodesText || '')
        .split(/[\s,]+/)
        .map((p) => p.trim())
        .filter((p) => /^\d{6}$/.test(p));

      await updateSettings({
        brandName: form.brandName,
        supportEmail: form.supportEmail,
        whatsappNumber: form.whatsappNumber,
        instagramHandle: form.instagramHandle,
        gstNumber: form.gstNumber,
        pickupLocation: form.pickupLocation,
        pickupPincode: form.pickupPincode,
        returnWindowDays: Number(form.returnWindowDays),
        shippingConfig: {
          ...existingCfg,
          codEnabled: Boolean(form.codEnabled),
          codAdvancePercent: Math.min(100, Math.max(0, Number(form.codAdvancePercent ?? 20))),
          codMinOrderPaise: Math.round(Number(form.codMinOrderInr || 0) * 100),
          codMaxOrderPaise: Math.round(Number(form.codMaxOrderInr || 0) * 100),
          codFeePaise: Math.round(Number(form.codFeeInr || 0) * 100),
          codExcludedPincodes: parsedExcluded,
        },
      }).unwrap();
      toast.success('Store & COD settings saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save settings');
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Settings — Tummala Admin" />
      <h1 className="text-2xl font-semibold text-espresso-900">Store Settings</h1>

      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-espresso-900">General Store Settings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Brand Name" value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} />
            <Input label="GST Number" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
            <Input label="Support Email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
            <Input label="WhatsApp Number" value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} />
            <Input label="Instagram Handle" value={form.instagramHandle} onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })} />
            <Input label="Return Window (Days)" type="number" value={form.returnWindowDays} onChange={(e) => setForm({ ...form, returnWindowDays: e.target.value })} />
            <Input label="Shiprocket Pickup Location" value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })} />
            <Input label="Pickup Pincode" value={form.pickupPincode} onChange={(e) => setForm({ ...form, pickupPincode: e.target.value })} />
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-espresso-900">
                Cash on Delivery (COD) Management
              </h2>
              <p className="mt-0.5 text-xs text-espresso-600">
                Control COD availability, 20% advance payment requirement, order limits, and fees.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-espresso-900">
              <input
                type="checkbox"
                checked={form.codEnabled}
                onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
                className="h-4 w-4 rounded border-beige-300"
              />
              Enable COD
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="COD Advance Payment (%)"
              type="number"
              min={0}
              max={100}
              value={form.codAdvancePercent}
              onChange={(e) => setForm({ ...form, codAdvancePercent: e.target.value })}
            />
            <Input
              label="COD Min Order (₹)"
              type="number"
              min={0}
              value={form.codMinOrderInr}
              onChange={(e) => setForm({ ...form, codMinOrderInr: e.target.value })}
            />
            <Input
              label="COD Max Order (₹)"
              type="number"
              min={0}
              value={form.codMaxOrderInr}
              onChange={(e) => setForm({ ...form, codMaxOrderInr: e.target.value })}
            />
            <Input
              label="COD Handling Fee (₹)"
              type="number"
              min={0}
              value={form.codFeeInr}
              onChange={(e) => setForm({ ...form, codFeeInr: e.target.value })}
            />
            <div className="sm:col-span-2">
              <Input
                label="COD-Excluded Pincodes"
                value={form.codExcludedPincodesText}
                onChange={(e) => setForm({ ...form, codExcludedPincodesText: e.target.value })}
                placeholder="Comma-separated 6-digit pincodes"
              />
            </div>
          </div>
        </Card>

        <Button type="submit" variant="primary" isLoading={saving}>
          Save Settings
        </Button>
      </form>
    </div>
  );
}
