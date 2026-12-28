import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useVerifyEmailMutation } from '../../features/auth/authApi.js';
import SeoHead from '../../components/common/SeoHead.jsx';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [verifyEmail, { isLoading }] = useVerifyEmailMutation();
  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;

    verifyEmail({ token })
      .unwrap()
      .then(() => {
        setStatus('success');
        setMessage('Your email address has been verified.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err?.data?.message || 'Verification link is invalid or has expired.');
      });
  }, [token, verifyEmail]);

  return (
    <div className="text-center">
      <SeoHead title="Verify Email — Tummala Group" />
      <h1 className="text-2xl font-semibold text-espresso-900">Email Verification</h1>

      {isLoading || status === 'verifying' ? (
        <p className="mt-4 text-sm text-espresso-700">Verifying your email...</p>
      ) : status === 'success' ? (
        <div className="mt-6 space-y-4">
          <CheckCircle2 className="mx-auto h-10 w-10 text-pastel-sage" />
          <p className="text-sm text-espresso-800">{message}</p>
          <Link to="/profile" className="btn-primary inline-flex">
            Continue to Account
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <XCircle className="mx-auto h-10 w-10 text-pastel-terracotta" />
          <p className="text-sm text-espresso-800">
            {message || 'No verification token was provided.'}
          </p>
          <Link to="/login" className="btn-secondary inline-flex">
            Go to Sign In
          </Link>
        </div>
      )}
    </div>
  );
}
