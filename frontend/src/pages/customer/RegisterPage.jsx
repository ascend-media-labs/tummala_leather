import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { registerFormSchema } from '../../features/auth/authSchemas.js';
import { useRegisterUserMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [registerUser, { isLoading }] = useRegisterUserMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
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
      <h1 className="text-center text-2xl font-semibold text-espresso-900">Create Account</h1>
      <p className="mt-1 text-center text-sm text-espresso-700">
        Join Tummala Group for effortless Pan-India leather shopping.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            Full Name
          </label>
          <input
            type="text"
            {...register('name')}
            placeholder="Ananya Reddy"
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.name.message}</p>
          )}
        </div>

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
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            Mobile Number (Optional)
          </label>
          <input
            type="tel"
            {...register('phone')}
            placeholder="9876543210"
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            Password
          </label>
          <input
            type="password"
            {...register('password')}
            placeholder="Minimum 8 characters"
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
            Confirm Password
          </label>
          <input
            type="password"
            {...register('confirmPassword')}
            placeholder="Re-enter password"
            className="mt-1.5 w-full rounded-xl border border-beige-300 bg-ivory-50 px-4 py-2.5 text-sm focus:border-leather-500 focus:outline-none"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-pastel-terracotta">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-espresso-700">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-leather-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
