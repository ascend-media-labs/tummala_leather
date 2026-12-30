import { policyFor, policies } from '../../features/customer/atelierContent.js';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function PolicyPage({ policyKey = 'returnPolicy' }) {
  const copy = useStoreCopy('Policy');

  const { data, isLoading } = useGetPublicCmsQuery();
  const title = copy[policyKey] || 'Policy';
  const saved = data?.data?.legalPolicies?.[policyKey];
  const content = policyFor(policyKey, saved);
  const isDefault = !saved?.trim() || saved.trim().startsWith('[Placeholder');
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
          {!isDefault && latestVersion && (
            <Badge variant="tan">
              v{latestVersion.version} {copy.updated}{' '}
              {new Date(latestVersion.updatedAt).toLocaleDateString('en-IN')}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.loadingPolicy}</p>
        ) : (
          <div className="mt-6 max-w-3xl space-y-6 text-sm leading-7 text-espresso-700 sm:text-base">
            {content.split(/\n\s*\n/).map((paragraph, index) => {
              const [heading, ...lines] = paragraph.split('\n');
              return content === policies[policyKey] ? (
                <section key={index}>
                  <h2 className="mb-1 text-xl font-semibold">{heading}</h2>
                  <p>{lines.join(' ')}</p>
                </section>
              ) : (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-5 border-t border-beige-200 pt-5 text-sm font-medium underline underline-offset-4">
          <Link to="/contact">{copy.contactUs}</Link>
          {['cookiePolicy', 'privacyPolicy'].includes(policyKey) ? (
            <Link to="/privacy-center">{copy.visitThePrivacyConsentCenter}</Link>
          ) : (
            <Link to="/track-order">{copy.trackOrder}</Link>
          )}
        </div>
      </Card>
    </div>
  );
}
