import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerFormSchema } from '../../features/auth/authSchemas.js';
import { useRegisterUserMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function RegisterPage() {
  const copy = useStoreCopy('Register');

  const navigate = useNavigate();
  const [registerUser, { isLoading }] = useRegisterUserMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    mode: 'onTouched',
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone.trim(),
        password: values.password,
      }).unwrap();
      toast.success('Account created! Please check your email to verify.');
      navigate('/profile', { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Registration failed');
    }
  };

  return (
    <div>
      <SeoHead title="Create Account — Tummala Group" />
      <h1 className="text-center text-2xl font-semibold text-espresso-900">{copy.createAccount}</h1>
      <p className="mt-1 text-center text-sm text-espresso-700">
        {copy.joinTummalaGroupForEffortlessPan}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="registration-grid" noValidate>
        <div className="col-span-full">
          <label
            htmlFor="register-name"
            className="block text-xs font-medium uppercase tracking-wider text-espresso-700"
          >
            {copy.fullName}
          </label>
          <input
            type="text"
            id="register-name"
            autoComplete="name"
            {...register('name')}
            placeholder={copy.ananyaReddy}
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-medium uppercase tracking-wider text-espresso-700"
          >
            {copy.emailAddress} <span className="text-pastel-terracotta">*</span>
          </label>
          <input
            type="email"
            id="register-email"
            autoComplete="email"
            required
            {...register('email')}
            placeholder={copy.youExampleCom}
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-phone"
            className="block text-xs font-medium uppercase tracking-wider text-espresso-700"
          >
            {copy.mobileNumber || 'Mobile Number'} <span className="text-pastel-terracotta">*</span>
          </label>
          <input
            type="tel"
            id="register-phone"
            autoComplete="tel"
            inputMode="numeric"
            maxLength={10}
            required
            {...register('phone')}
            placeholder={copy.text9876543210}
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-medium uppercase tracking-wider text-espresso-700"
          >
            {copy.password}
          </label>
          <div className="relative mt-1.5">
            <input
              type={showPassword ? 'text' : 'password'}
              id="register-password"
              autoComplete="new-password"
              {...register('password')}
              placeholder={copy.minimum8Characters}
              className="w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 pr-11 text-sm focus:border-leather-500 focus:outline-none"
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
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-confirmPassword"
            className="block text-xs font-medium uppercase tracking-wider text-espresso-700"
          >
            {copy.confirmPassword}
          </label>
          <div className="relative mt-1.5">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="register-confirmPassword"
              autoComplete="new-password"
              {...register('confirmPassword')}
              placeholder={copy.reEnterPassword}
              className="w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 pr-11 text-sm focus:border-leather-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-espresso-600 hover:text-espresso-900"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary col-span-full w-full">
          {isLoading ? copy.creatingAccount : copy.createAccount}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-espresso-700">
        {copy.alreadyHaveAnAccount}{' '}
        <Link to="/login" className="font-medium text-leather-600 hover:underline">
          {copy.signIn}
        </Link>
      </p>
    </div>
  );
}
