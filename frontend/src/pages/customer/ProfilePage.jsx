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
import {
  changePasswordFormSchema,
  profileFormSchema,
} from '../../features/auth/authSchemas.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function ProfilePage() {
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
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <SeoHead title="My Account — Tummala Group" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-espresso-900">My Account</h1>
          <p className="mt-1 text-sm text-espresso-700">{user?.email}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-beige-100 px-3.5 py-1.5 text-xs font-medium text-leather-700">
          <ShieldCheck className="h-4 w-4" />
          {user?.isEmailVerified ? 'Email Verified' : 'Email Pending Verification'}
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="card-pastel space-y-4 p-6">
          <h2 className="text-xl font-semibold text-espresso-900">Profile Details</h2>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Full Name
            </label>
            <input
              type="text"
              {...profileForm.register('name')}
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {profileForm.formState.errors.name && (
              <p className="mt-1 text-xs text-pastel-terracotta">
                {profileForm.formState.errors.name.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Mobile Number
            </label>
            <input
              type="tel"
              {...profileForm.register('phone')}
              placeholder="9876543210"
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {profileForm.formState.errors.phone && (
              <p className="mt-1 text-xs text-pastel-terracotta">
                {profileForm.formState.errors.phone.message}
              </p>
            )}
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form
          onSubmit={passwordForm.handleSubmit(onChangePassword)}
          className="card-pastel space-y-4 p-6"
        >
          <h2 className="text-xl font-semibold text-espresso-900">Change Password</h2>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Current Password
            </label>
            <input
              type="password"
              {...passwordForm.register('currentPassword')}
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {passwordForm.formState.errors.currentPassword && (
              <p className="mt-1 text-xs text-pastel-terracotta">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              New Password
            </label>
            <input
              type="password"
              {...passwordForm.register('newPassword')}
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {passwordForm.formState.errors.newPassword && (
              <p className="mt-1 text-xs text-pastel-terracotta">
                {passwordForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Confirm Password
            </label>
            <input
              type="password"
              {...passwordForm.register('confirmPassword')}
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {passwordForm.formState.errors.confirmPassword && (
              <p className="mt-1 text-xs text-pastel-terracotta">
                {passwordForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>
          <button type="submit" disabled={changingPass} className="btn-secondary">
            {changingPass ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      <div className="card-pastel p-6">
        <h2 className="text-xl font-semibold text-espresso-900">Active Sessions</h2>
        <p className="mt-1 text-xs text-espresso-700">
          Manage devices currently signed into your Tummala Group account.
        </p>

        {loadingSessions ? (
          <p className="mt-4 text-sm text-espresso-700">Loading sessions...</p>
        ) : sessions.length === 0 ? (
          <p className="mt-4 text-sm text-espresso-700">No active sessions found.</p>
        ) : (
          <ul className="mt-4 divide-y divide-beige-200">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-espresso-900">
                    {s.userAgent || 'Browser Session'}{' '}
                    {s.isCurrent && (
                      <span className="ml-2 rounded-full bg-pastel-sage/20 px-2 py-0.5 text-[11px] font-medium text-pastel-sage">
                        Current
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-espresso-700">IP: {s.ipAddress || 'Unknown'}</p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-pastel-terracotta hover:bg-beige-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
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
