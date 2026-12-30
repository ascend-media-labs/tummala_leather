import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function PolicyPage({ policyKey = 'returnPolicy' }) {
  const copy = useStoreCopy('Policy');

  const { data, isLoading } = useGetPublicCmsQuery();
  const title = copy[policyKey] || 'Policy';
  const content = data?.data?.legalPolicies?.[policyKey];
  const versions = (data?.data?.legalPolicyVersions || []).filter((v) => v.policyKey === policyKey);
  const latestVersion = versions.length > 0 ? versions[versions.length - 1] : null;

  return (
    <div className="py-10">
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
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: title }]} />

      <Card className="mt-6 p-8 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold text-espresso-900">{title}</h1>
          {latestVersion && (
            <Badge variant="tan">
              v{latestVersion.version} {copy.updated}{' '}
              {new Date(latestVersion.updatedAt).toLocaleDateString('en-IN')}
            </Badge>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-beige-200 bg-ivory-100 p-3 text-xs text-espresso-700">
          {copy.notePlaceholdersSuchAsBusinessRegistration}
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.loadingPolicy}</p>
        ) : (
          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-espresso-700">
            {content || 'Policy details can be configured via Admin CMS.'}
          </p>
        )}

        <div className="mt-8 border-t border-beige-200 pt-5 text-xs text-espresso-700">
          {copy.needToManageYourConsentOr}{' '}
          <Link to="/privacy-center" className="font-medium text-leather-600 underline">
            {copy.visitThePrivacyConsentCenter}
          </Link>
          .
        </div>
      </Card>
    </div>
  );
}
