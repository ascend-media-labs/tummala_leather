import { Link } from 'react-router-dom';
import { storyFor } from '../../features/customer/atelierContent.js';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs } from '../../components/common/index.js';
import { useGetPublicCmsQuery } from '../../features/customer/storefrontApi.js';

export default function AboutPage() {
  const copy = useStoreCopy('About');

  const { data, isLoading } = useGetPublicCmsQuery();
  const about = data?.data?.aboutUs;

  return (
    <div className="py-10">
      <SeoHead title="About Us — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.aboutUs }]} />

      <section className="mt-6 sm:mt-10">
        {isLoading ? (
          <p className="text-sm text-espresso-700">{copy.loadingStory}</p>
        ) : (
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div className={`@container min-w-0 ${about?.imageUrl ? 'md:col-span-7' : 'md:col-span-12'}`}>
              <p className="text-xs font-medium uppercase tracking-widest text-leather-500">
                {copy.ourHeritage}
              </p>
              <h1 className="mt-2 text-[min(7cqw,2.25rem)] font-semibold leading-tight tracking-tight text-espresso-900">
                {about?.heading || 'Crafted in India, Built to Age'}
              </h1>
              <p className="mt-5 max-w-prose whitespace-pre-line text-left text-sm leading-relaxed text-espresso-700 sm:text-base">
                {storyFor(about)}
              </p>
              <div className="mt-6 flex flex-wrap gap-5 text-sm font-medium underline underline-offset-4">
                <Link to="/shop">{copy.shopCollection}</Link>
                <Link to="/contact">{copy.askTeam}</Link>
              </div>
            </div>
            {about?.imageUrl && (
              <div className="md:col-span-5">
                <img
                  src={about.imageUrl}
                  alt={about.heading || ''}
                  className="h-72 w-full rounded-xl object-cover sm:h-80 md:h-[360px]"
                />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
