import { Link } from 'react-router-dom';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

const TITLES = {
  privacyPolicy: 'Privacy Policy',
  termsOfService: 'Terms and Conditions',
  shippingPolicy: 'Shipping Policy',
  returnPolicy: 'Return and Refund Policy',
  cancellationPolicy: 'Cancellation Policy',
  cookiePolicy: 'Cookie Policy',
};

export default function PolicyPage({ policyKey = 'returnPolicy' }) {
  const { data, isLoading } = useGetPublicCmsQuery();
  const title = TITLES[policyKey] || 'Policy';
  const content = data?.data?.legalPolicies?.[policyKey];
  const versions = (data?.data?.legalPolicyVersions || []).filter(
    (v) => v.policyKey === policyKey
  );
  const latestVersion = versions.length > 0 ? versions[versions.length - 1] : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <SeoHead
        title={`${title} — Tummala Group`}
        description={`${title} for Tummala Group leather goods store.`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
            { '@type': 'ListItem', position: 2, name: title },
          ],
        }}
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />

      <Card className="mt-6 p-8 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold text-espresso-900">{title}</h1>
          {latestVersion && (
            <Badge variant="tan">
              v{latestVersion.version} • Updated{' '}
              {new Date(latestVersion.updatedAt).toLocaleDateString('en-IN')}
            </Badge>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-beige-200 bg-ivory-100 p-3 text-xs text-espresso-700">
          Note: Placeholders (such as business registration, GSTIN, grievance contact, and
          committed timelines) are configurable in Admin CMS and should be reviewed against
          applicable Indian legal requirements before publication.
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">Loading policy...</p>
        ) : (
          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-espresso-700">
            {content || 'Policy details can be configured via Admin CMS.'}
          </p>
        )}

        <div className="mt-8 border-t border-beige-200 pt-5 text-xs text-espresso-700">
          Need to manage your consent or submit a data privacy request?{' '}
          <Link to="/privacy-center" className="font-medium text-leather-600 underline">
            Visit the Privacy & Consent Center
          </Link>
          .
        </div>
      </Card>
    </div>
  );
}
