import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginFormSchema } from '../../features/auth/authSchemas.js';
import { useLoginUserMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function LoginPage() {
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
      toast.error(err?.data?.message || 'Unable to sign in');
    }
  };

  return (
    <div>
      <SeoHead title="Sign In — Tummala Group" />
      <h1 className="text-center text-2xl font-semibold text-espresso-900">Welcome Back</h1>
      <p className="mt-1 text-center text-sm text-espresso-700">
        Sign in to view your orders, wishlist, and saved addresses.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            Email Address
          </label>
          <input
            type="email"
            {...register('email')}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-leather-600 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <input
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
              placeholder="••••••••"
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

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-espresso-700">
        New to Tummala Group?{' '}
        <Link to="/register" className="font-medium text-leather-600 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
