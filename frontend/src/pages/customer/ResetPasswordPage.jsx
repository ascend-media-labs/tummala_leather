import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { resetPasswordFormSchema } from '../../features/auth/authSchemas.js';
import { useResetPasswordMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function ResetPasswordPage() {
  const copy = useStoreCopy('ResetPassword');

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: {
      token: searchParams.get('token') || '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values) => {
    try {
      await resetPassword({ token: values.token, password: values.password }).unwrap();
      toast.success('Password updated! Please sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Reset failed');
    }
  };

  return (
    <div>
      <SeoHead title="Reset Password — Tummala Group" />
      <h1 className="text-center text-2xl font-semibold text-espresso-900">{copy.resetPassword}</h1>
      <p className="mt-1 text-center text-sm text-espresso-700">
        {copy.chooseAStrongNewPasswordFor}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            {copy.resetToken}
          </label>
          <input
            type="text"
            {...register('token')}
            placeholder={copy.pasteResetToken}
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.token && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.token.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            {copy.newPassword}
          </label>
          <input
            type="password"
            {...register('password')}
            placeholder={copy.minimum8Characters}
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            {copy.confirmNewPassword}
          </label>
          <input
            type="password"
            {...register('confirmPassword')}
            placeholder={copy.reEnterPassword}
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? copy.updating : copy.resetPassword}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-espresso-700">
        <Link to="/login" className="font-medium text-leather-600 hover:underline">
          {copy.backToSignIn}
        </Link>
      </p>
    </div>
  );
}
