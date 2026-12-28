import env from '../config/env.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import asyncHandler from '../utils/asyncHandler.js';

const STATIC_PUBLIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/shop', changefreq: 'daily', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.6' },
  { path: '/faqs', changefreq: 'weekly', priority: '0.6' },
  { path: '/privacy-policy', changefreq: 'monthly', priority: '0.4' },
  { path: '/terms', changefreq: 'monthly', priority: '0.4' },
  { path: '/shipping-policy', changefreq: 'monthly', priority: '0.4' },
  { path: '/returns-policy', changefreq: 'monthly', priority: '0.4' },
  { path: '/cancellation-policy', changefreq: 'monthly', priority: '0.4' },
  { path: '/cookie-policy', changefreq: 'monthly', priority: '0.4' },
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const getSitemapXml = asyncHandler(async (_req, res) => {
  const baseUrl = (env.frontendUrl || 'http://localhost:5173').replace(/\/$/, '');

  const [products, categories] = await Promise.all([
    Product.find({ status: 'published' }).select('slug updatedAt').lean(),
    Category.find({ isActive: true }).select('slug updatedAt').lean(),
  ]);

  const urls = [];

  for (const route of STATIC_PUBLIC_ROUTES) {
    urls.push({
      loc: `${baseUrl}${route.path}`,
      changefreq: route.changefreq,
      priority: route.priority,
    });
  }

  for (const category of categories) {
    if (!category.slug) continue;
    urls.push({
      loc: `${baseUrl}/category/${encodeURIComponent(category.slug)}`,
      lastmod: category.updatedAt ? new Date(category.updatedAt).toISOString() : undefined,
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  for (const product of products) {
    if (!product.slug) continue;
    urls.push({
      loc: `${baseUrl}/product/${encodeURIComponent(product.slug)}`,
      lastmod: product.updatedAt ? new Date(product.updatedAt).toISOString() : undefined,
      changefreq: 'daily',
      priority: '0.8',
    });
  }

  const xmlItems = urls
    .map(
      (item) =>
        `  <url>\n    <loc>${escapeXml(item.loc)}</loc>${
          item.lastmod ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : ''
        }\n    <changefreq>${item.changefreq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlItems}\n</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.status(200).send(xml);
});

export const getRobotsTxt = asyncHandler(async (_req, res) => {
  const baseUrl = (env.frontendUrl || 'http://localhost:5173').replace(/\/$/, '');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /account',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /orders',
    'Disallow: /login',
    'Disallow: /register',
    'Disallow: /forgot-password',
    'Disallow: /reset-password',
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ];

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.status(200).send(lines.join('\n'));
});
