import { useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import { selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice.js';
import {
  useGetMyPrivacyRequestsQuery,
  useSubmitPrivacyRequestMutation,
  useUpdateMyConsentMutation,
} from '../../features/customer/storefrontApi.js';
import { getStoredCookieConsent, saveCookieConsent } from '../../utils/analytics.js';

export default function PrivacyCenterPage() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  const storedCookie = getStoredCookieConsent();

  const [cookieAnalytics, setCookieAnalytics] = useState(Boolean(storedCookie?.analytics));
  const [cookieMarketing, setCookieMarketing] = useState(Boolean(storedCookie?.marketing));
  const [emailMarketing, setEmailMarketing] = useState(
    Boolean(user?.marketingConsent?.email)
  );
  const [whatsappMarketing, setWhatsappMarketing] = useState(
    Boolean(user?.marketingConsent?.whatsapp)
  );

  const [reqForm, setReqForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    requestType: 'access',
    details: '',
  });

  const [updateMyConsent, { isLoading: savingConsent }] = useUpdateMyConsentMutation();
  const [submitRequest, { isLoading: submitting }] = useSubmitPrivacyRequestMutation();
  const { data: myRequestsData, refetch } = useGetMyPrivacyRequestsQuery(undefined, {
    skip: !isAuthenticated,
  });

  const handleSaveConsent = async () => {
    saveCookieConsent({ analytics: cookieAnalytics, marketing: cookieMarketing });
    if (isAuthenticated) {
      try {
        await updateMyConsent({
          cookieConsent: { analytics: cookieAnalytics, marketing: cookieMarketing },
          marketingConsent: { email: emailMarketing, whatsapp: whatsappMarketing },
        }).unwrap();
      } catch (err) {
        toast.error(err?.data?.message || 'Unable to sync consent with account');
        return;
      }
    }
    toast.success('Privacy and consent preferences saved');
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    try {
      await submitRequest(reqForm).unwrap();
      toast.success('Privacy request submitted');
      setReqForm((prev) => ({ ...prev, details: '' }));
      if (isAuthenticated) refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to submit privacy request');
    }
  };

  const myRequests = myRequestsData?.data?.requests || [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <SeoHead
        title="Privacy & Consent Center — Tummala Group"
        description="Manage cookie preferences, marketing consent, and data privacy requests."
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Privacy & Consent Center' }]} />

      <h1 className="mt-6 text-3xl font-semibold text-espresso-900">
        Privacy & Consent Center
      </h1>
      <p className="mt-2 text-sm text-espresso-700">
        Manage your cookie and marketing preferences or submit a data access, correction,
        deletion, or grievance request.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-espresso-900">Cookie & Marketing Consent</h2>
          <div className="mt-4 space-y-3 text-sm text-espresso-800">
            <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
              <span>Essential Cookies (Required)</span>
              <input type="checkbox" checked disabled className="accent-leather-600" />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
              <span>Analytics (GA4 — No PII)</span>
              <input
                type="checkbox"
                checked={cookieAnalytics}
                onChange={(e) => setCookieAnalytics(e.target.checked)}
                className="accent-leather-600"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
              <span>Campaign Attribution Cookies</span>
              <input
                type="checkbox"
                checked={cookieMarketing}
                onChange={(e) => setCookieMarketing(e.target.checked)}
                className="accent-leather-600"
              />
            </label>

            {isAuthenticated && (
              <>
                <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
                  <span>Email Updates & Offers</span>
                  <input
                    type="checkbox"
                    checked={emailMarketing}
                    onChange={(e) => setEmailMarketing(e.target.checked)}
                    className="accent-leather-600"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
                  <span>WhatsApp Transactional & Offer Updates</span>
                  <input
                    type="checkbox"
                    checked={whatsappMarketing}
                    onChange={(e) => setWhatsappMarketing(e.target.checked)}
                    className="accent-leather-600"
                  />
                </label>
              </>
            )}
          </div>
          <Button className="mt-4" onClick={handleSaveConsent} isLoading={savingConsent}>
            Save Preferences
          </Button>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-espresso-900">Submit a Privacy Request</h2>
          <form onSubmit={handleSubmitRequest} className="mt-4 space-y-3">
            <Input
              label="Full Name"
              value={reqForm.name}
              onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={reqForm.email}
              onChange={(e) => setReqForm({ ...reqForm, email: e.target.value })}
              required
            />
            <SelectDropdown
              label="Request Type"
              value={reqForm.requestType}
              onChange={(e) => setReqForm({ ...reqForm, requestType: e.target.value })}
              options={[
                { value: 'access', label: 'Data Access' },
                { value: 'correction', label: 'Data Correction' },
                { value: 'deletion', label: 'Account / Data Deletion' },
                { value: 'consent_withdrawal', label: 'Consent Withdrawal' },
                { value: 'grievance', label: 'Privacy Grievance' },
              ]}
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-espresso-800">
                Request Details
              </label>
              <textarea
                rows={3}
                value={reqForm.details}
                onChange={(e) => setReqForm({ ...reqForm, details: e.target.value })}
                required
                minLength={10}
                placeholder="Describe your request (minimum 10 characters)..."
                className="w-full rounded-xl border border-beige-200 bg-ivory-50 px-3 py-2 text-sm text-espresso-900 focus:border-leather-600 focus:outline-none"
              />
            </div>
            <Button type="submit" isLoading={submitting}>
              Submit Request
            </Button>
          </form>
        </Card>
      </div>

      {isAuthenticated && myRequests.length > 0 && (
        <Card className="mt-6 p-6">
          <h2 className="text-lg font-semibold text-espresso-900">My Privacy Requests</h2>
          <div className="mt-4 space-y-3">
            {myRequests.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-beige-200 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-espresso-900">
                    {r.requestType.replace(/_/g, ' ').toUpperCase()}
                  </p>
                  <p className="mt-0.5 text-espresso-700">{r.details}</p>
                </div>
                <Badge variant={r.status === 'completed' ? 'sage' : 'tan'}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
