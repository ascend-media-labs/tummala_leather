import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { forgotPasswordFormSchema } from '../../features/auth/authSchemas.js';
import { useForgotPasswordMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function ForgotPasswordPage() {
  const copy = useStoreCopy('ForgotPassword');

  const [submitted, setSubmitted] = useState(false);
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    try {
      await forgotPassword(values).unwrap();
      setSubmitted(true);
      toast.success('Reset instructions sent if the account exists.');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to process request');
    }
  };

  return (
    <div>
      <SeoHead title="Forgot Password — Tummala Group" />
      <h1 className="text-center text-2xl font-semibold text-espresso-900">
        {copy.forgotPassword}
      </h1>
      <p className="mt-1 text-center text-sm text-espresso-700">{copy.enterYourEmailAndWeWill}</p>

      {submitted ? (
        <div className="mt-6 rounded-xl border border-beige-200 bg-beige-100/70 p-4 text-center text-sm text-espresso-800">
          {copy.ifAnAccountExistsForThat}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              {copy.emailAddress}
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder={copy.youExampleCom}
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-pastel-terracotta">{errors.email.message}</p>
            )}
          </div>
          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? copy.sending : copy.sendResetLink}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-espresso-700">
        {copy.rememberedYourPassword}{' '}
        <Link to="/login" className="font-medium text-leather-600 hover:underline">
          {copy.backToSignIn}
        </Link>
      </p>
    </div>
  );
}
