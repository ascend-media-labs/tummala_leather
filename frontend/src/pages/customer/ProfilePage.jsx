import { useState } from 'react';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Pencil, ShieldCheck, X } from 'lucide-react';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import { useUpdateProfileMutation } from '../../features/auth/authApi.js';
import { profileFormSchema } from '../../features/auth/authSchemas.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function ProfilePage() {
  const copy = useStoreCopy('Profile');

  const user = useSelector(selectCurrentUser);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [updateProfile, { isLoading: savingProfile }] = useUpdateProfileMutation();

  const profileForm = useForm({
    resolver: zodResolver(profileFormSchema),
    values: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const onSaveProfile = async (values) => {
    try {
      await updateProfile(values).unwrap();
      toast.success('Profile updated');
      setIsEditingProfile(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update profile');
    }
  };

  const handleCancelEdit = () => {
    profileForm.reset({
      name: user?.name || '',
      phone: user?.phone || '',
    });
    setIsEditingProfile(false);
  };

  return (
    <div className="space-y-5 [overflow-wrap:anywhere] [&_p]:text-left">
      <SeoHead title="My Account — Tummala Group" />
      <div className="flex flex-wrap items-center justify-between gap-3 storefront-card px-4 sm:px-5 py-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C5F44]">
            Account Overview
          </p>
          <p className="text-sm font-medium text-[#1E140F]">{user?.email}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
            user?.isEmailVerified
              ? 'bg-green-50 text-green-900'
              : 'bg-[#FAF6F0] text-[#7A4928]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          {user?.isEmailVerified ? copy.emailVerified : copy.emailPendingVerification}
        </span>
      </div>

      <div className="storefront-card space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C5F44]">
              Personal Info
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-semibold text-[#1E140F]">
              {copy.profileDetails}
            </h2>
          </div>
          {!isEditingProfile && (
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#241611] transition-colors hover:bg-[#EFE4D8]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          )}
        </div>

        {!isEditingProfile ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-[#705e52]">
                {copy.fullName}
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#1E140F]">
                {user?.name || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-[#705e52]">
                {copy.mobileNumber}
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#1E140F]">
                {user?.phone || 'Not added'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-[#705e52]">
                Email Address
              </dt>
              <dd className="mt-1 text-sm font-medium text-[#1E140F]">
                {user?.email || '—'}
              </dd>
            </div>
          </dl>
        ) : (
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#4A372D]">
                {copy.fullName}
              </label>
              <input
                type="text"
                {...profileForm.register('name')}
                className="mt-1.5 w-full rounded-xl bg-[#F7F4F0] px-4 py-2.5 text-sm text-[#1E140F] focus-visible:outline-2 focus-visible:outline-leather-600"
              />
              {profileForm.formState.errors.name && (
                <p className="mt-1 text-xs text-red-700">
                  {profileForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#4A372D]">
                {copy.mobileNumber}
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...profileForm.register('phone')}
                placeholder={copy.text9876543210}
                className="mt-1.5 w-full rounded-xl bg-[#F7F4F0] px-4 py-2.5 text-sm text-[#1E140F] focus-visible:outline-2 focus-visible:outline-leather-600"
              />
              {profileForm.formState.errors.phone && (
                <p className="mt-1 text-xs text-red-700">
                  {profileForm.formState.errors.phone.message}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center justify-center rounded-full bg-[#241611] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#3D281F] disabled:opacity-60"
              >
                {savingProfile ? copy.saving : copy.saveProfile}
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={savingProfile}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#4A372D] transition-colors hover:bg-[#FAF6F0] disabled:opacity-60"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
