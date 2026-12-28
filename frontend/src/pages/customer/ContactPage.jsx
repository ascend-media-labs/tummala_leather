import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function ContactPage() {
  const { data, isLoading } = useGetPublicCmsQuery();
  const contact = data?.data?.contactInfo;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <SeoHead title="Contact Us — Tummala Group" />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />

      <Card className="mt-6 p-8 sm:p-10">
        <h1 className="text-3xl font-semibold text-espresso-900">Contact Atelier</h1>
        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">Loading contact details...</p>
        ) : (
          <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Email
              </p>
              <p className="mt-1 text-espresso-900">{contact?.email || 'support@tummalagroup.com'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Phone
              </p>
              <p className="mt-1 text-espresso-900">{contact?.phone || 'Available via WhatsApp'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Location
              </p>
              <p className="mt-1 text-espresso-900">{contact?.address || 'Hyderabad, India'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Hours
              </p>
              <p className="mt-1 text-espresso-900">{contact?.hours || 'Mon–Sat, 10 AM – 7 PM IST'}</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
