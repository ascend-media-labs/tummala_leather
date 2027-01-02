import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Backpack, BriefcaseBusiness, ShoppingBag } from 'lucide-react';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useGetProductsQuery } from '../../features/customer/catalogApi.js';
import { availableUnits, useAddProduct } from '../../features/customer/useAddProduct.js';
import './EditorialBagsBeltsSection.css';

function ToteIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path d="M5 12h22l2 16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM10 15V9a6 6 0 0 1 12 0v6" />
    </svg>
  );
}

function BeltIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="none"
      strokeLinejoin="round"
    >
      <ellipse cx="16" cy="12" rx="14" ry="5" />
      <path d="M2 12v7c0 6.5 28 6.5 28 0v-7M4 14c4-5 20-5 24 0" />
      <rect x="11" y="16" width="10" height="8" rx="1" fill="#f9ecdd" />
      <path d="M15 20h2" />
    </svg>
  );
}

const price = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
});
const isBelt = (product) =>
  product.category?.slug
    ? /\bbelts?\b/i.test(product.category.slug)
    : /\bbelts?\b/i.test([product.slug, product.name].join(' '));
const variantsOf = (product) =>
  (product?.variants || []).filter((v) => v.sku && v.isActive !== false);

function BeltSpotlight({ products, copy }) {
  const { addProduct, isLoading } = useAddProduct();
  const featured = products.filter(isBelt);
  const { data } = useGetProductsQuery(
    { category: 'leather-belts', limit: 8 },
    { skip: featured.some((p) => variantsOf(p).some(availableUnits)) }
  );
  const belts = [...featured, ...(data?.data?.products || []).filter(isBelt)];
  const product = belts.find((p) => variantsOf(p).some(availableUnits)) || belts[0];
  const variants = variantsOf(product);
  const variant = variants.find(availableUnits) || variants[0];
  const title = product?.name?.replace('[DEV SAMPLE] ', '') || copy.fallbackTitle;
  const link = product?.slug ? '/product/' + product.slug : copy.routeShopCategoryLeatherBelts2;
  const photo =
    variant?.images?.[0]?.url ||
    product?.images?.[0]?.url ||
    product?.image?.url ||
    product?.imageUrl;
  const [failed, setFailed] = useState(null);
  const usePhoto = photo && photo !== failed;
  return (
    <article className="style-card">
      <Link to={link} aria-label={title} className="absolute inset-0">
        <img
          loading="lazy"
          className={usePhoto ? 'style-product' : 'style-photo'}
          src={usePhoto ? photo : copy.imageImagesHeroEditorialBeltJpg}
          alt=""
          onError={() => setFailed(photo)}
        />
      </Link>
      <div className="style-copy">
        <span className="style-kicker style-badge">{copy.productBadge}</span>
        <h3>
          <Link to={link}>{title}</Link>
        </h3>
        {Number.isFinite(variant?.sellingPricePaise) && (
          <strong>{price.format(variant.sellingPricePaise / 100)}</strong>
        )}
        {variants.length === 1 ? (
          <button
            className="style-btn"
            type="button"
            disabled={!availableUnits(variant) || isLoading}
            onClick={() => addProduct(product, variant)}
          >
            {availableUnits(variant) ? copy.addToCart : copy.soldOut}
            <ShoppingBag aria-hidden="true" />
          </button>
        ) : (
          <Link to={link} className="style-btn">
            {variants.length ? copy.chooseOptions : copy.viewPiece}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}

export default function EditorialBagsBeltsSection({ products = [] }) {
  const copy = useStoreCopy('EditorialBagsBelts');
  const [selected, select] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      select((prev) => (prev + 1) % 4);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [paused]);
  const collections = [
    [
      copy.shoulderToteBags,
      copy.routeShopCategoryLeatherBags,
      copy.imageImagesHeroHandbagJpg,
      ToteIcon,
    ],
    [
      copy.artisanalLeatherBelts,
      copy.routeShopCategoryLeatherBelts,
      copy.imageImagesHeroEditorialBeltJpg,
      BeltIcon,
    ],
    [
      copy.laptopWorkBags,
      copy.routeShopQLaptop,
      copy.imageImagesHeroLaptopBagJpg,
      BriefcaseBusiness,
    ],
    [
      copy.backpacksWeekenders,
      copy.routeShopQBackpack,
      copy.imageImagesHeroEditorialBackpackJpg,
      Backpack,
    ],
  ];
  const [label, to, image] = collections[selected];
  const split = copy.ofStyle.lastIndexOf(' ') + 1;
  return (
    <section className="style-editorial mx-[calc(50%-50cqw)] mt-6" aria-labelledby="style-title">
      <div
        className="style-hero"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <Link to={to} className="style-art" aria-label={label}>
          <img
            loading="lazy"
            className={selected >= 2 ? 'style-product' : 'style-photo'}
            src={image}
            alt=""
          />
        </Link>
        <div className="storefront-width relative pointer-events-none">
          <div className="style-intro pointer-events-auto">
            <p className="style-kicker">{copy.tummalaAtelierMinimalisticLeatherGoods}</p>
            <h2 id="style-title">
              {copy.theElements}
              <br />
              {copy.ofStyle.slice(0, split)}
              <em>{copy.ofStyle.slice(split)}</em>
            </h2>
            <p>{copy.intro}</p>
            <Link
              className="style-btn pointer-events-auto"
              to={selected ? to : copy.routeShopCategoryLeatherBags2}
            >
              {copy.explore}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <nav
            aria-label={copy.categories}
            className="style-tabs pointer-events-auto"
          >
            {collections.map(([name, href, , Icon], i) => (
              <Link
                key={i}
                to={href}
                data-selected={i === selected}
                onMouseEnter={() => select(i)}
                onFocus={() => select(i)}
              >
                <Icon aria-hidden="true" strokeWidth={1.45} />
                <span>{name}</span>
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="storefront-width grid grid-cols-2 gap-2.5 py-4 sm:gap-4 sm:py-5 lg:gap-6 lg:py-6">
        <Link className="style-card" to={copy.routeShopCategoryLeatherBelts2}>
          <img
            className="style-photo"
            loading="lazy"
            src={copy.imageImagesHeroEditorialBeltJpg2}
            alt={copy.altTummalaLeatherBelts}
          />
          <div className="style-copy">
            <span className="style-kicker">{copy.artisanalBelts}</span>
            <h3>{copy.beltTitle}</h3>
            <span className="style-rule" />
            <span className="style-btn style-outline">
              {copy.shopBelts}
              <ArrowRight aria-hidden="true" />
            </span>
          </div>
        </Link>
        <BeltSpotlight products={products} copy={copy} />
      </div>
    </section>
  );
}
