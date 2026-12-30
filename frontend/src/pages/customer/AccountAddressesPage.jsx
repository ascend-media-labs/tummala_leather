import ActionPage, { useActionPage } from '../../components/common/ActionPage.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, MapPin, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card, Input } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import {
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useGetAddressesQuery,
  useSetDefaultAddressMutation,
} from '../../features/customer/orderApi.js';

const addressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']).default('Home'),
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'),
  line1: z.string().trim().min(4, 'Address line 1 is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, 'Valid 6-digit Indian pincode required'),
});

export default function AccountAddressesPage() {
  const copy = useStoreCopy('AccountAddresses');

  const { action, openPage, back } = useActionPage();
  const { data, isLoading } = useGetAddressesQuery();
  const [createAddress, { isLoading: saving }] = useCreateAddressMutation();
  const [deleteAddress] = useDeleteAddressMutation();
  const [setDefault] = useSetDefaultAddressMutation();

  const addresses = data?.data?.addresses || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: 'Home',
      fullName: '',
      phone: '',
      line1: '',
      city: '',
      state: '',
      pincode: '',
    },
  });

  const onSave = async (values) => {
    try {
      await createAddress({ ...values, isDefault: addresses.length === 0 }).unwrap();
      toast.success('Address saved');
      reset();
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save address');
    }
  };

  if (action === 'add')
    return (
      <ActionPage onBack={back} title={copy.addShippingAddress}>
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <Input label={copy.fullName} {...register('fullName')} error={errors.fullName?.message} />
          <Input label={copy.mobileNumber} {...register('phone')} error={errors.phone?.message} />
          <Input label={copy.addressLine1} {...register('line1')} error={errors.line1?.message} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label={copy.city} {...register('city')} error={errors.city?.message} />
            <Input label={copy.state} {...register('state')} error={errors.state?.message} />
            <Input label={copy.pincode} {...register('pincode')} error={errors.pincode?.message} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => back()}>
              {copy.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              {copy.save}
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  return (
    <div className="space-y-6">
      <SeoHead title="Saved Addresses — Tummala Group" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-espresso-900">{copy.savedAddresses}</h2>
        <Button variant="primary" size="sm" onClick={() => openPage('add')}>
          <Plus className="h-4 w-4" />
          {copy.addAddress}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-espresso-700">{copy.loadingAddresses}</p>
      ) : addresses.length === 0 ? (
        <EmptyState
          title={copy.noSavedAddresses}
          description={copy.saveYourPanIndiaDeliveryAddresses}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <Card key={addr._id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-espresso-900">
                    <MapPin className="h-4 w-4 text-leather-600" />
                    {addr.fullName}
                  </span>
                  <Badge variant={addr.isDefault ? 'sage' : 'default'}>
                    {addr.isDefault ? copy.default : addr.label}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-espresso-700">
                  {addr.line1}, {addr.city}, {addr.state} — {addr.pincode}
                </p>
                <p className="mt-1 text-xs text-espresso-700">
                  {copy.mobile} {addr.phone}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-beige-200 pt-3">
                {!addr.isDefault && (
                  <Button variant="secondary" size="sm" onClick={() => setDefault(addr._id)}>
                    <Check className="h-3.5 w-3.5" />
                    {copy.setDefault}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => deleteAddress(addr._id)}
                  aria-label="Delete address"
                  className="ml-auto rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
