import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

import { DEFAULT_FAQS } from '../../features/customer/defaultFaqs.js';

export default function FaqPage() {
  const copy = useStoreCopy('Faq');

  const { data, isLoading } = useGetPublicCmsQuery();
  const cmsFaqs = data?.data?.faqs;
  const faqs = Array.isArray(cmsFaqs) && cmsFaqs.length > 0 ? cmsFaqs : DEFAULT_FAQS;

  return (
    <div className="py-10">
      <SeoHead
        title="Frequently Asked Questions — Tummala Group"
        description="Answers to common questions about Tummala Group leather products, orders, shipping, and returns."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
            { '@type': 'ListItem', position: 2, name: 'FAQs' },
          ],
        }}
      />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.faqs }]} />

      <h1 className="mt-6 text-3xl font-semibold text-espresso-900">
        {copy.frequentlyAskedQuestions}
      </h1>
      <p className="mt-2 text-sm text-espresso-700">{copy.everythingYouNeedToKnowAbout}</p>

      {isLoading ? (
        <p className="mt-6 text-sm text-espresso-700">{copy.loadingFaqs}</p>
      ) : (
        <div className="mt-6 space-y-4">
          {faqs.map((faq, idx) => (
            <Card key={faq._id || idx} className="p-6">
              {faq.category && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-leather-600">
                  {faq.category}
                </p>
              )}
              <h2 className="mt-1 text-lg font-semibold text-espresso-900">{faq.question}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-espresso-700">
                {faq.answer}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
