import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginFormSchema } from '../../features/auth/authSchemas.js';
import { useLoginUserMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function LoginPage() {
  const copy = useStoreCopy('Login');

  const navigate = useNavigate();
  const location = useLocation();
  const [loginUser, { isLoading }] = useLoginUserMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      await loginUser(values).unwrap();
      toast.success('Welcome back to Tummala Group');
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to sign in', { id: 'login-error' });
    }
  };

  return (
    <div>
      <SeoHead title="Sign In | Tummala Group" />
      <h1>{copy.welcomeBack}</h1>
      <p className="mt-3 text-sm leading-6 text-[#705e52]">{copy.signInToAccessYourOrders}</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
        <div>
          <label htmlFor="email" className="block font-medium uppercase">
            {copy.emailAddress}
          </label>
          <input
            type="email"
            id="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
            placeholder={copy.youExampleCom}
            className="mt-1.5 w-full px-4"
          />
          {errors.email && (
            <p id="email-error" role="alert" className="mt-1 text-xs text-[#a43122]">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="password" className="block font-medium uppercase">
              {copy.password}
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#705e52] underline underline-offset-4 hover:text-[#2c1c12]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
              placeholder={copy.enterYourPassword}
              className="w-full px-4 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-espresso-600 hover:text-espresso-900"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" role="alert" className="mt-1 text-xs text-[#a43122]">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full gap-3 disabled:opacity-60"
        >
          {isLoading ? copy.signingIn : copy.signIn}
          {!isLoading && <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#705e52]">
        {copy.newToTummala}{' '}
        <Link to="/register" className="font-semibold underline underline-offset-4">
          {copy.createAnAccount}
        </Link>
      </p>
    </div>
  );
}
