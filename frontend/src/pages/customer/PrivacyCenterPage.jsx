import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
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
  const copy = useStoreCopy('PrivacyCenter');

  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  const storedCookie = getStoredCookieConsent();

  const [cookieAnalytics, setCookieAnalytics] = useState(Boolean(storedCookie?.analytics));
  const [cookieMarketing, setCookieMarketing] = useState(Boolean(storedCookie?.marketing));
  const [emailMarketing, setEmailMarketing] = useState(Boolean(user?.marketingConsent?.email));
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
    <div className="py-10">
      <SeoHead
        title="Privacy & Consent Center — Tummala Group"
        description="Manage cookie preferences, marketing consent, and data privacy requests."
      />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.privacyConsentCenter }]} />

      <h1 className="mt-6 text-3xl font-semibold text-espresso-900">{copy.privacyConsentCenter}</h1>
      <p className="mt-2 text-sm text-espresso-700">
        {copy.manageYourCookieAndMarketingPreferences}
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-espresso-900">{copy.cookieMarketingConsent}</h2>
          <div className="mt-4 space-y-3 text-sm text-espresso-800">
            <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
              <span>{copy.essentialCookiesRequired}</span>
              <input type="checkbox" checked disabled className="accent-leather-600" />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
              <span>{copy.analyticsGa4NoPii}</span>
              <input
                type="checkbox"
                checked={cookieAnalytics}
                onChange={(e) => setCookieAnalytics(e.target.checked)}
                className="accent-leather-600"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
              <span>{copy.campaignAttributionCookies}</span>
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
                  <span>{copy.emailUpdatesOffers}</span>
                  <input
                    type="checkbox"
                    checked={emailMarketing}
                    onChange={(e) => setEmailMarketing(e.target.checked)}
                    className="accent-leather-600"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-beige-200 p-3">
                  <span>{copy.whatsappTransactionalOfferUpdates}</span>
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
            {copy.savePreferences}
          </Button>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-espresso-900">{copy.submitAPrivacyRequest}</h2>
          <form onSubmit={handleSubmitRequest} className="mt-4 space-y-3">
            <Input
              label={copy.fullName}
              value={reqForm.name}
              onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })}
              required
            />
            <Input
              label={copy.emailAddress}
              type="email"
              value={reqForm.email}
              onChange={(e) => setReqForm({ ...reqForm, email: e.target.value })}
              required
            />
            <SelectDropdown
              label={copy.requestType}
              value={reqForm.requestType}
              onChange={(e) => setReqForm({ ...reqForm, requestType: e.target.value })}
              options={[
                { value: 'access', label: copy.dataAccess },
                { value: 'correction', label: copy.dataCorrection },
                { value: 'deletion', label: copy.accountDataDeletion },
                { value: 'consent_withdrawal', label: copy.consentWithdrawal },
                { value: 'grievance', label: copy.privacyGrievance },
              ]}
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-espresso-800">
                {copy.requestDetails}
              </label>
              <textarea
                rows={3}
                value={reqForm.details}
                onChange={(e) => setReqForm({ ...reqForm, details: e.target.value })}
                required
                minLength={10}
                placeholder={copy.describeYourRequestMinimum10Characters}
                className="w-full rounded-xl border border-beige-200 bg-ivory-50 px-3 py-2 text-sm text-espresso-900 focus:border-leather-600 focus:outline-none"
              />
            </div>
            <Button type="submit" isLoading={submitting}>
              {copy.submitRequest}
            </Button>
          </form>
        </Card>
      </div>

      {isAuthenticated && myRequests.length > 0 && (
        <Card className="mt-6 p-6">
          <h2 className="text-lg font-semibold text-espresso-900">{copy.myPrivacyRequests}</h2>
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
