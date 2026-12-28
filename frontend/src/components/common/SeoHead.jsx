import { Head } from '@unhead/react';

const DEFAULT_DESCRIPTION =
  'Tummala Group crafts timeless, pastel-inspired premium leather bags, wallets, belts, and accessories across India.';

export default function SeoHead({
  title = 'Tummala Group — Handcrafted Leather Goods',
  description = DEFAULT_DESCRIPTION,
  canonicalPath,
  ogType = 'website',
  ogImage,
  noindex = false,
  jsonLd,
}) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const pathname =
    canonicalPath || (typeof window !== 'undefined' ? window.location.pathname : '/');
  const canonicalUrl = origin ? `${origin}${pathname}` : pathname;
  const schemas = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : jsonLd ? [jsonLd] : [];

  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}
      {!noindex && canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      <meta property="og:site_name" content="Tummala Group" />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {ogImage && <meta property="og:image" content={ogImage} />}
      <meta name="twitter:card" content={ogImage ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {schemas.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Head>
  );
}
