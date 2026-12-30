import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function AboutPage() {
  const copy = useStoreCopy('About');

  const { data, isLoading } = useGetPublicCmsQuery();
  const about = data?.data?.aboutUs;

  return (
    <div className="py-10">
      <SeoHead title="About Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.aboutUs }]} />

      <Card className="mt-6 p-8 sm:p-10">
        {isLoading ? (
          <p className="text-sm text-espresso-700">{copy.loadingStory}</p>
        ) : (
          <>
            <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
              {copy.ourHeritage}
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-espresso-900 sm:text-4xl">
              {about?.heading || 'Crafted in India, Built to Age'}
            </h1>
            {about?.imageUrl && (
              <img
                src={about.imageUrl}
                alt={about.heading || ''}
                className="mt-5 max-h-96 w-full rounded-xl object-cover"
              />
            )}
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
