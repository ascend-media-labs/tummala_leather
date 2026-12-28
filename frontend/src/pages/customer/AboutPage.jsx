import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function AboutPage() {
  const { data, isLoading } = useGetPublicCmsQuery();
  const about = data?.data?.aboutUs;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <SeoHead title="About Us — Tummala Group" />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />

      <Card className="mt-6 p-8 sm:p-10">
        {isLoading ? (
          <p className="text-sm text-espresso-700">Loading story...</p>
        ) : (
          <>
            <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
              Our Heritage
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-espresso-900 sm:text-4xl">
              {about?.heading || 'Crafted in India, Built to Age'}
            </h1>
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-espresso-700 sm:text-base">
              {about?.story ||
                'Tummala Group crafts timeless, pastel-inspired full-grain leather bags, wallets, and belts.'}
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
