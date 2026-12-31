import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { selectCurrentUser } from '../../features/auth/authSlice.js';
import {
  useChangePasswordMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
  useUpdateProfileMutation,
} from '../../features/auth/authApi.js';
import { changePasswordFormSchema, profileFormSchema } from '../../features/auth/authSchemas.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function ProfilePage() {
  const copy = useStoreCopy('Profile');

  const user = useSelector(selectCurrentUser);
  const [updateProfile, { isLoading: savingProfile }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: changingPass }] = useChangePasswordMutation();
  const { data: sessionsData, isLoading: loadingSessions } = useGetSessionsQuery();
  const [revokeSession] = useRevokeSessionMutation();

  const profileForm = useForm({
    resolver: zodResolver(profileFormSchema),
    values: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const passwordForm = useForm({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSaveProfile = async (values) => {
    try {
      await updateProfile(values).unwrap();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update profile');
    }
  };

  const onChangePassword = async (values) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      passwordForm.reset();
      toast.success('Password updated and other sessions signed out');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update password');
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await revokeSession(id).unwrap();
      toast.success('Session revoked');
    } catch (err) {
      toast.error(err?.data?.message || 'Could not revoke session');
    }
  };

  const sessions = sessionsData?.data?.sessions || [];

  return (
    <div className="space-y-6">
      <SeoHead title="My Account — Tummala Group" />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D9CA] bg-[#FAF6F0] px-5 py-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C5F44]">
            Account Overview
          </p>
          <p className="text-sm font-medium text-[#1E140F]">{user?.email}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
            user?.isEmailVerified
              ? 'border-green-200 bg-green-50 text-green-900'
              : 'border-[#E6D9CA] bg-white text-[#7A4928]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          {user?.isEmailVerified ? copy.emailVerified : copy.emailPendingVerification}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={profileForm.handleSubmit(onSaveProfile)}
          className="space-y-4 rounded-2xl border border-[#E6D9CA] bg-white p-6 shadow-soft"
        >
          <div className="border-b border-[#EFE6DA] pb-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C5F44]">
              Personal Info
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-semibold text-[#1E140F]">
              {copy.profileDetails}
            </h2>
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#4A372D]">
              {copy.fullName}
            </label>
            <input
              type="text"
              {...profileForm.register('name')}
              className="mt-1.5 w-full rounded-xl border border-[#DFD2C3] bg-[#FCF9F5] px-4 py-2.5 text-sm text-[#1E140F] focus:border-[#7A4928] focus:bg-white focus:outline-none"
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
              className="mt-1.5 w-full rounded-xl border border-[#DFD2C3] bg-[#FCF9F5] px-4 py-2.5 text-sm text-[#1E140F] focus:border-[#7A4928] focus:bg-white focus:outline-none"
            />
            {profileForm.formState.errors.phone && (
              <p className="mt-1 text-xs text-red-700">
                {profileForm.formState.errors.phone.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center justify-center rounded-full bg-[#241611] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#3D281F] disabled:opacity-60"
          >
            {savingProfile ? copy.saving : copy.saveProfile}
          </button>
        </form>

        <form
          onSubmit={passwordForm.handleSubmit(onChangePassword)}
          className="space-y-4 rounded-2xl border border-[#E6D9CA] bg-white p-6 shadow-soft"
        >
          <div className="border-b border-[#EFE6DA] pb-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C5F44]">
              Security
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-semibold text-[#1E140F]">
              {copy.changePassword}
            </h2>
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#4A372D]">
              {copy.currentPassword}
            </label>
            <input
              type="password"
              {...passwordForm.register('currentPassword')}
              className="mt-1.5 w-full rounded-xl border border-[#DFD2C3] bg-[#FCF9F5] px-4 py-2.5 text-sm text-[#1E140F] focus:border-[#7A4928] focus:bg-white focus:outline-none"
            />
            {passwordForm.formState.errors.currentPassword && (
              <p className="mt-1 text-xs text-red-700">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#4A372D]">
              {copy.newPassword}
            </label>
            <input
              type="password"
              {...passwordForm.register('newPassword')}
              className="mt-1.5 w-full rounded-xl border border-[#DFD2C3] bg-[#FCF9F5] px-4 py-2.5 text-sm text-[#1E140F] focus:border-[#7A4928] focus:bg-white focus:outline-none"
            />
            {passwordForm.formState.errors.newPassword && (
              <p className="mt-1 text-xs text-red-700">
                {passwordForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#4A372D]">
              {copy.confirmPassword}
            </label>
            <input
              type="password"
              {...passwordForm.register('confirmPassword')}
              className="mt-1.5 w-full rounded-xl border border-[#DFD2C3] bg-[#FCF9F5] px-4 py-2.5 text-sm text-[#1E140F] focus:border-[#7A4928] focus:bg-white focus:outline-none"
            />
            {passwordForm.formState.errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-700">
                {passwordForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={changingPass}
            className="inline-flex items-center justify-center rounded-full border border-[#241611] bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#241611] transition-colors hover:bg-[#241611] hover:text-white disabled:opacity-60"
          >
            {changingPass ? copy.updating : copy.updatePassword}
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-[#E6D9CA] bg-white p-6 shadow-soft">
        <div className="border-b border-[#EFE6DA] pb-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C5F44]">
            Devices
          </p>
          <h2 className="mt-0.5 font-serif text-xl font-semibold text-[#1E140F]">
            {copy.activeSessions}
          </h2>
          <p className="mt-1 text-xs text-[#5C463A]">
            {copy.manageDevicesCurrentlySignedIntoYour}
          </p>
        </div>

        {loadingSessions ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.loadingSessions}</p>
        ) : sessions.length === 0 ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.noActiveSessionsFound}</p>
        ) : (
          <ul className="mt-4 divide-y divide-beige-200">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-espresso-900">
                    {s.userAgent || 'Browser Session'}{' '}
                    {s.isCurrent && (
                      <span className="ml-2 rounded-full bg-pastel-sage/20 px-2 py-0.5 text-[11px] font-medium text-pastel-sage">
                        {copy.current}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-espresso-700">
                    {copy.ip} {s.ipAddress || 'Unknown'}
                  </p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-pastel-terracotta hover:bg-beige-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {copy.revoke}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
