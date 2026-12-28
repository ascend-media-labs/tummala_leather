import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

const DEFAULT_FAQS = [
  {
    category: 'Craftsmanship',
    question: 'What leather is used in Tummala Group products?',
    answer:
      'Product-specific leather material and care instructions are listed on each product page and configured directly in our catalog.',
  },
  {
    category: 'Orders & Payments',
    question: 'Which payment methods are supported?',
    answer:
      'We support UPI, debit cards, and credit cards through Razorpay, alongside eligible Cash on Delivery orders where configured.',
  },
  {
    category: 'Shipping & Returns',
    question: 'How do I check delivery availability and return eligibility?',
    answer:
      'Enter your 6-digit Indian pincode on any product page or at checkout to check serviceability. Return eligibility is governed by our Return and Refund Policy.',
  },
];

export default function FaqPage() {
  const { data, isLoading } = useGetPublicCmsQuery();
  const cmsFaqs = data?.data?.faqs;
  const faqs = Array.isArray(cmsFaqs) && cmsFaqs.length > 0 ? cmsFaqs : DEFAULT_FAQS;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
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
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQs' }]} />

      <h1 className="mt-6 text-3xl font-semibold text-espresso-900">
        Frequently Asked Questions
      </h1>
      <p className="mt-2 text-sm text-espresso-700">
        Everything you need to know about our leather craft, orders, shipping, and policies.
      </p>

      {isLoading ? (
        <p className="mt-6 text-sm text-espresso-700">Loading FAQs...</p>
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
