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
  });

  useEffect(() => {
    const s = data?.data?.settings;
    if (s) {
      setForm({
        brandName: s.brandName || 'Tummala Group',
        supportEmail: s.supportEmail || '',
        whatsappNumber: s.whatsappNumber || '',
        instagramHandle: s.instagramHandle || 'tummalagroup',
        gstNumber: s.gstNumber || '',
        pickupLocation: s.pickupLocation || 'Primary',
        pickupPincode: s.pickupPincode || '500033',
        returnWindowDays: s.returnWindowDays ?? 7,
      });
    }
  }, [data]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateSettings({
        ...form,
        returnWindowDays: Number(form.returnWindowDays),
      }).unwrap();
      toast.success('Store settings saved');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save settings');
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Settings — Tummala Admin" />
      <h1 className="text-2xl font-semibold text-espresso-900">Store Settings</h1>

      <Card className="max-w-2xl p-6">
        <form onSubmit={handleSave} className="space-y-4">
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
          <Button type="submit" variant="primary" isLoading={saving}>
            Save Settings
          </Button>
        </form>
      </Card>
    </div>
  );
}
