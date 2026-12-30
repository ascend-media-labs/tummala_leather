import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function ContactPage() {
  const copy = useStoreCopy('Contact');

  const { data, isLoading } = useGetPublicCmsQuery();
  const contact = data?.data?.contactInfo;

  return (
    <div className="py-10">
      <SeoHead title="Contact Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.contact }]} />

      <Card className="mt-6 p-8 sm:p-10">
        <h1 className="text-3xl font-semibold text-espresso-900">{copy.contactAtelier}</h1>
        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.loadingContactDetails}</p>
        ) : (
          <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                {copy.email}
              </p>
              <p className="mt-1 text-espresso-900">
                {contact?.email || 'support@tummalagroup.com'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                {copy.phone}
              </p>
              <p className="mt-1 text-espresso-900">{contact?.phone || 'Available via WhatsApp'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                {copy.location}
              </p>
              <p className="mt-1 text-espresso-900">{contact?.address || 'Hyderabad, India'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                {copy.hours}
              </p>
              <p className="mt-1 text-espresso-900">
                {contact?.hours || 'Mon–Sat, 10 AM – 7 PM IST'}
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
