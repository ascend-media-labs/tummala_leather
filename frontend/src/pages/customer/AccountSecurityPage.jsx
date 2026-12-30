import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, Card, Input } from '../../components/common/index.js';
import { changePasswordFormSchema } from '../../features/auth/authSchemas.js';
import {
  useChangePasswordMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
} from '../../features/auth/authApi.js';

export default function AccountSecurityPage() {
  const copy = useStoreCopy('AccountSecurity');

  const [changePassword, { isLoading: changingPass }] = useChangePasswordMutation();
  const { data: sessionsData, isLoading: loadingSessions } = useGetSessionsQuery();
  const [revokeSession] = useRevokeSessionMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onChangePassword = async (values) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      reset();
      toast.success('Password updated and other sessions signed out');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update password');
    }
  };

  const sessions = sessionsData?.data?.sessions || [];

  return (
    <div className="space-y-6">
      <SeoHead title="Security & Password — Tummala Group" />

      <Card className="p-6">
        <h2 className="text-xl font-semibold text-espresso-900">{copy.changePassword}</h2>
        <form onSubmit={handleSubmit(onChangePassword)} className="mt-4 max-w-md space-y-4">
          <Input
            label={copy.currentPassword}
            type="password"
            {...register('currentPassword')}
            error={errors.currentPassword?.message}
          />
          <Input
            label={copy.newPassword}
            type="password"
            {...register('newPassword')}
            error={errors.newPassword?.message}
          />
          <Input
            label={copy.confirmNewPassword}
            type="password"
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
          />
          <Button type="submit" variant="primary" isLoading={changingPass}>
            {copy.updatePassword}
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold text-espresso-900">{copy.activeSessions}</h2>
        {loadingSessions ? (
          <p className="mt-3 text-sm text-espresso-700">{copy.loadingSessions}</p>
        ) : sessions.length === 0 ? (
          <p className="mt-3 text-sm text-espresso-700">{copy.noActiveSessions}</p>
        ) : (
          <ul className="mt-4 divide-y divide-beige-200 text-sm">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-medium text-espresso-900">
                    {s.userAgent || 'Browser Session'} {s.isCurrent && '(Current)'}
                  </p>
                  <p className="text-xs text-espresso-700">
                    {copy.ip} {s.ipAddress || 'Unknown'}
                  </p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => revokeSession(s.id)}
                    aria-label="Revoke session"
                    className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
