import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo.jsx';
import SeoHead from '../../components/common/SeoHead.jsx';
import { loginFormSchema } from '../../features/auth/authSchemas.js';
import { useLoginAdminMutation } from '../../features/auth/authApi.js';
import { selectIsAdmin, selectIsAuthenticated } from '../../features/auth/authSlice.js';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isAdmin = useSelector(selectIsAdmin);
  const [loginAdmin, { isLoading }] = useLoginAdminMutation();
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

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
      const payload = {
        email: values.email,
        password: values.password,
        ...(values.mfaCode ? { mfaCode: values.mfaCode } : {}),
      };
      const res = await loginAdmin(payload).unwrap();
      if (res?.data?.mfaRequired) {
        setMfaRequired(true);
        toast('Enter your 6-digit authenticator code');
        return;
      }
      toast.success('Signed in to Tummala Admin Console');
      const destination = location.state?.from?.pathname || '/admin';
      navigate(destination, { replace: true });
    } catch (err) {
      toast.error(err?.data?.message || 'Admin authentication failed');
    }
  };

  return (
    <div className="admin-theme flex min-h-screen items-center justify-center bg-gradient-to-br from-[#EFE7DC] via-[#F6F3EE] to-[#FFFFFF] px-4">
      <SeoHead title="Admin Sign In — Tummala Group" noindex />
      <div className="card-pastel w-full max-w-md p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo to="/" />
        </div>

        <div className="flex items-center justify-center gap-2 text-xs font-medium uppercase tracking-widest text-leather-700">
          <LockKeyhole className="h-3.5 w-3.5" />
          Restricted Console
        </div>
        <h1 className="mt-2 text-center text-2xl font-semibold text-espresso-900">
          Admin Sign In
        </h1>
        <p className="mt-1 text-center text-sm text-espresso-700">
          Authorized Tummala Group administrators and superadmins only.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Admin Email
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder="admin@tummalagroup.com"
              className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-pastel-terracotta">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
              Password
            </label>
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

          {mfaRequired && (
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
                Authenticator Code (MFA)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                {...register('mfaCode')}
                placeholder="123456"
                className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm tracking-widest focus:border-leather-500 focus:outline-none"
              />
              {errors.mfaCode && (
                <p className="mt-1 text-xs text-pastel-terracotta">{errors.mfaCode.message}</p>
              )}
            </div>
          )}

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? 'Verifying...' : 'Sign In to Console'}
          </button>
        </form>
      </div>
    </div>
  );
}
