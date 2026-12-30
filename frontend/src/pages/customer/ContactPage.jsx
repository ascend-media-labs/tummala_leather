import { Link } from 'react-router-dom';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function ContactPage() {
  const copy = useStoreCopy('Contact');

  const { data, isLoading } = useGetPublicCmsQuery();
  const contact = data?.data?.contactInfo;
  const email = contact?.email || 'support@tummalagroup.com';
  const whatsApp = data?.data?.socialLinks?.whatsappNumber?.replace(/\D/g, '');

  return (
    <div className="py-10">
      <SeoHead title="Contact Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.contact }]} />

      <Card className="mt-6 p-8 sm:p-10">
        <h1 className="text-3xl font-semibold text-espresso-900">{copy.contactAtelier}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-espresso-700">{copy.productAdvice}</p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-espresso-700">{copy.orderSupport}</p>
        {isLoading ? (
          <p className="mt-4 text-sm text-espresso-700">{copy.loadingContactDetails}</p>
        ) : (
          <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                {copy.email}
              </p>
              <p className="mt-1 text-espresso-900">
                <a className="break-all underline" href={`mailto:${email}`}>
                  {email}
                </a>
              </p>
            </div>
            {(contact?.phone || whatsApp) && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider">{copy.phone}</p>
                {contact?.phone && (
                  <a className="mt-1 block underline" href={`tel:${contact.phone}`}>
                    {contact.phone}
                  </a>
                )}
                {whatsApp && (
                  <a className="mt-1 block underline" href={`https://wa.me/${whatsApp}`}>
                    WhatsApp
                  </a>
                )}
              </div>
            )}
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
        <div className="mt-7 flex flex-wrap gap-5 border-t border-beige-200 pt-5 text-sm underline underline-offset-4">
          <Link to="/track-order">{copy.trackOrder}</Link>
          <Link to="/returns-policy">{copy.returns}</Link>
          <Link to="/faqs">{copy.faqs}</Link>
        </div>
      </Card>
    </div>
  );
}
