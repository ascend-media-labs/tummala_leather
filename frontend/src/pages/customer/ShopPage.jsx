import ActionPage, {
  useActionPage,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Eye, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Breadcrumbs,
  Button,
  Drawer,
  Input,
  Pagination,
  ProductCard,
  ProductCardSkeleton,
  SelectDropdown,
} from '../../components/common/index.js';
import { EmptyState, ErrorState } from '../../components/FeedbackStates.jsx';
import { selectIsAuthenticated } from '../../features/auth/authSlice.js';
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  useGetWishlistQuery,
  useToggleWishlistMutation,
} from '../../features/customer/catalogApi.js';

import { availableUnits, useAddProduct } from '../../features/customer/useAddProduct.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

function activeVariants(product) {
  return (product?.variants || []).filter((v) => v.sku && v.isActive !== false);
}

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function ShopPage({ mode = 'shop' }) {
  const copy = useStoreCopy('Shop');
  const SORT_OPTIONS = [
    { value: 'newest', label: copy.newestArrivals },
    { value: 'price_asc', label: copy.priceLowToHigh },
    { value: 'price_desc', label: copy.priceHighToLow },
    { value: 'rating', label: copy.topRated },
  ];
  const PRICE_RANGES = [
    { label: copy.under2000, min: '', max: '2000' },
    { label: copy.text20005000, min: '2000', max: '5000' },
    { label: copy.above5000, min: '5000', max: '' },
  ];

  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { action, id, openPage, back } = useActionPage();

  const [selectedSku, setSelectedSku] = useState('');
  const { addProduct, isLoading: adding, pendingId } = useAddProduct();
  function openPreview(product) {
    const variants = activeVariants(product);
    setSelectedSku(variants.length === 1 ? variants[0].sku : '');
    openPage('view', product._id);
  }

  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      category: routeCategorySlug || searchParams.get('category') || '',
      color: searchParams.get('color') || '',
      size: searchParams.get('size') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      inStock: searchParams.get('inStock') || '',
      featured: searchParams.get('featured') || '',
      bestseller: searchParams.get('bestseller') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page')) || 1,
    }),
    [routeCategorySlug, searchParams]
  );

  const { data: catData } = useGetCategoriesQuery();
  const { data, isLoading, isError, refetch } = useGetProductsQuery(filters);
  const { data: wishlistData } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const [toggleWishlist] = useToggleWishlistMutation();

  const categories = catData?.data?.categories || [];
  const products = data?.data?.products || [];
  const quickPreviewProduct = products.find((product) => String(product._id) === id);
  const options = activeVariants(quickPreviewProduct);
  const chosen = options.length === 1 ? options[0] : options.find((v) => v.sku === selectedSku);
  const inStock = options.some(availableUnits);

  const pagination = data?.data?.pagination || { page: 1, totalPages: 0, total: 0 };
  const facets = data?.data?.facets || { colors: [], sizes: [] };

  const wishlistedIds = useMemo(
    () => new Set((wishlistData?.data?.items || []).map((i) => i.product?._id || i.product)),
    [wishlistData]
  );

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null || value === undefined) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') {
      next.delete('page');
    }
    if (key === 'category' && routeCategorySlug) {
      const qs = next.toString();
      navigate(qs ? `/shop?${qs}` : '/shop');
      return;
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams());
    if (routeCategorySlug) {
      navigate('/shop');
    }
  };

  const handleWishlistToggle = async (product) => {
    if (!isAuthenticated) {
      toast('Please sign in to save items to your wishlist');
      navigate('/login');
      return;
    }
    try {
      const res = await toggleWishlist({ productId: product._id }).unwrap();
      toast.success(res.message);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update wishlist');
    }
  };

  const pageTitle =
    mode === 'search'
      ? filters.q
        ? `Search: "${filters.q}"`
        : copy.searchCollection
      : filters.category
        ? categories.find((c) => c.slug === filters.category)?.name || copy.categoryCollection
        : copy.leatherCollection;

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-beige-200 pb-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-espresso-900">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {copy.filters}
        </span>
        <button
          type="button"
          onClick={resetAllFilters}
          className="text-[11px] font-medium uppercase tracking-wider text-espresso-600 hover:text-espresso-900 hover:underline"
        >
          {copy.cleanAll}
        </button>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso-900">
          {copy.categories}
        </h3>
        <div className="mt-3 space-y-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs lowercase">
            <input
              type="checkbox"
              checked={!filters.category}
              onChange={() => updateFilter('category', '')}
              className="h-3.5 w-3.5 rounded-none border-espresso-700 accent-espresso-900"
            />
            <span
              className={
                !filters.category ? 'font-semibold text-espresso-900' : 'text-espresso-700'
              }
            >
              {copy.allItems}
            </span>
          </label>
          {categories.map((cat) => (
            <label
              key={cat._id}
              className="flex cursor-pointer items-center gap-2.5 text-xs lowercase"
            >
              <input
                type="checkbox"
                checked={filters.category === cat.slug}
                onChange={() =>
                  updateFilter('category', filters.category === cat.slug ? '' : cat.slug)
                }
                className="h-3.5 w-3.5 rounded-none border-espresso-700 accent-espresso-900"
              />
              <span
                className={
                  filters.category === cat.slug
                    ? 'font-semibold text-espresso-900'
                    : 'text-espresso-700'
                }
              >
                {cat.name}
              </span>
            </label>
          ))}
        </div>
      </div>

      {facets.colors.length > 0 && (
        <div className="border-t border-beige-200 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso-900">
            {copy.color}
          </h3>
          <div className="mt-3 space-y-2">
            {facets.colors.map((c) => (
              <label key={c} className="flex cursor-pointer items-center gap-2.5 text-xs lowercase">
                <input
                  type="checkbox"
                  checked={filters.color === c}
                  onChange={() => updateFilter('color', filters.color === c ? '' : c)}
                  className="h-3.5 w-3.5 rounded-none border-espresso-700 accent-espresso-900"
                />
                <span
                  className={
                    filters.color === c ? 'font-semibold text-espresso-900' : 'text-espresso-700'
                  }
                >
                  {c}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {facets.sizes.length > 0 && (
        <div className="border-t border-beige-200 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-semibold text-espresso-900">{copy.size}</h3>
            {filters.size && (
              <button
                type="button"
                onClick={() => updateFilter('size', '')}
                className="text-xs text-leather-600 hover:underline"
              >
                {copy.reset}
              </button>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateFilter('size', filters.size === s ? '' : s)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  filters.size === s
                    ? 'border-espresso-900 bg-espresso-900 text-ivory-50'
                    : 'border-beige-200 bg-ivory-50 text-espresso-800 hover:bg-beige-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-beige-200 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-base font-semibold text-espresso-900">{copy.price}</h3>
          {(filters.minPrice || filters.maxPrice) && (
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('minPrice');
                next.delete('maxPrice');
                next.delete('page');
                setSearchParams(next);
              }}
              className="text-xs text-leather-600 hover:underline"
            >
              {copy.reset}
            </button>
          )}
        </div>
        <div className="mt-2.5 space-y-2">
          {PRICE_RANGES.map((range) => {
            const active = filters.minPrice === range.min && filters.maxPrice === range.max;
            return (
              <button
                key={range.label}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  if (range.min) next.set('minPrice', range.min);
                  else next.delete('minPrice');
                  if (range.max) next.set('maxPrice', range.max);
                  else next.delete('maxPrice');
                  next.delete('page');
                  setSearchParams(next);
                }}
                className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                  active ? 'bg-espresso-900 text-ivory-50' : 'text-espresso-700 hover:bg-beige-100'
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-beige-200 pt-5">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={filters.inStock === 'true'}
            onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : '')}
            className="accent-leather-600"
          />
          <span className="text-espresso-800">{copy.inStockOnly}</span>
        </label>
      </div>

      <Button variant="secondary" size="sm" className="w-full" onClick={resetAllFilters}>
        {copy.clearAllFilters}
      </Button>
    </div>
  );

  if (action === 'view' && !quickPreviewProduct)
    return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'view')
    return (
      <ActionPage
        onBack={back}
        title={quickPreviewProduct?.name}
        description={quickPreviewProduct?.leatherMaterial}
      >
        {quickPreviewProduct && (
          <div className="grid gap-5 sm:grid-cols-2">
            <img
              src={resolveLeatherImage(quickPreviewProduct)}
              alt={quickPreviewProduct.name}
              className="h-36 w-full rounded-lg bg-ivory-100 object-contain sm:h-72"
            />
            <div className="flex flex-col">
              <p className="text-lg font-semibold">
                {formatInr(
                  (chosen || options.find(availableUnits) || options[0])?.sellingPricePaise
                )}
              </p>
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-espresso-700">
                {quickPreviewProduct.shortDescription || quickPreviewProduct.description}
              </p>
              {options.length > 0 && (
                <fieldset className="my-4">
                  <legend className="mb-2 text-xs font-medium">{copy.chooseOption}</legend>
                  <div className="flex flex-wrap gap-2">
                    {options.map((v) => (
                      <button
                        key={v.sku}
                        type="button"
                        disabled={!availableUnits(v) || adding}
                        aria-pressed={selectedSku === v.sku}
                        onClick={() => setSelectedSku(v.sku)}
                        className="rounded-md border border-beige-200 px-3 py-2 text-xs aria-pressed:bg-espresso-900 aria-pressed:text-ivory-50 disabled:opacity-40 disabled:line-through"
                      >
                        {[v.color, v.size].filter(Boolean).join(' / ') || v.sku}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              <Button
                variant="editorial"
                className="mt-auto w-full"
                disabled={!availableUnits(chosen) || adding}
                onClick={async () => {
                  if (await addProduct(quickPreviewProduct, chosen)) back();
                }}
              >
                <ShoppingBag size={15} aria-hidden="true" />
                {!inStock ? copy.soldOut : adding ? copy.adding : copy.addToCart}
              </Button>
              <Link
                to={`/product/${quickPreviewProduct.slug}`}
                className="mt-3 block text-center text-xs underline underline-offset-4"
              >
                {copy.viewFullDetails}
              </Link>
            </div>
          </div>
        )}
      </ActionPage>
    );

  return (
    <div className="py-8">
      <SeoHead
        title={`${pageTitle} — Tummala Group`}
        description={`Browse ${pageTitle} — handcrafted leather bags, wallets, and accessories by Tummala Group.`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
            { '@type': 'ListItem', position: 2, name: pageTitle },
          ],
        }}
      />

      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.catalog }]} />

      {/* Minimalist Collection Tabs + Sort Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-beige-200 pb-4">
        <div className="flex flex-wrap items-center gap-6 text-xs font-medium uppercase tracking-[0.14em]">
          {[
            { label: copy.allCollection, param: '', val: '' },
            { label: copy.featured, param: 'featured', val: 'true' },
            { label: copy.bestsellers, param: 'bestseller', val: 'true' },
          ].map((tab) => {
            const isActive =
              tab.param === ''
                ? !searchParams.get('featured') && !searchParams.get('bestseller')
                : searchParams.get(tab.param) === tab.val;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('featured');
                  next.delete('bestseller');
                  if (tab.param) next.set(tab.param, tab.val);
                  next.delete('page');
                  setSearchParams(next);
                }}
                className={`border-b-2 pb-1.5 transition-colors ${
                  isActive
                    ? 'border-espresso-900 text-espresso-900'
                    : 'border-transparent text-espresso-600 hover:text-espresso-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-44 sm:w-52">
            <Input
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
              placeholder={copy.searchCatalog}
              leftIcon={<Search className="h-3.5 w-3.5" />}
            />
          </div>

          <div className="w-44">
            <SelectDropdown
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              options={SORT_OPTIONS}
              aria-label="Sort products"
            />
          </div>

          <Button
            variant="secondary"
            size="md"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {copy.filters}
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-2">
            {filterSidebarContent}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title={copy.unableToLoadProducts}
              message="Please check your connection and try again."
              onRetry={refetch}
            />
          ) : products.length === 0 ? (
            <EmptyState
              title={copy.noMatchingLeatherPiecesFound}
              description={copy.tryClearingSomeFiltersOrSearching}
              action={
                <Button variant="secondary" size="sm" onClick={resetAllFilters}>
                  {copy.resetFilters}
                </Button>
              }
            />
          ) : (
            <div className="space-y-8">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => {
                  const variants = activeVariants(product);
                  const soldOut = !variants.some(availableUnits);
                  return (
                    <div key={product._id} className="min-w-0">
                      <div className="relative">
                        <ProductCard
                          product={product}
                          isWishlisted={wishlistedIds.has(product._id)}
                          onWishlistToggle={handleWishlistToggle}
                        />
                        <button
                          type="button"
                          onClick={() => openPreview(product)}
                          aria-label={`Quick preview ${product.name}`}
                          className="absolute left-3 bottom-20 inline-flex items-center gap-1 rounded-full bg-ivory-50/95 px-2.5 py-1 text-[11px] font-medium text-espresso-900 shadow-soft hover:bg-ivory-50"
                        >
                          <Eye className="h-3 w-3" />
                          {copy.quickView}
                        </button>
                      </div>
                      <Button
                        variant="editorial"
                        className="mt-3 min-h-10 w-full"
                        disabled={soldOut || adding}
                        onClick={() =>
                          variants.length === 1
                            ? addProduct(product, variants[0])
                            : openPreview(product)
                        }
                      >
                        {!soldOut && <ShoppingBag size={15} aria-hidden="true" />}
                        {soldOut
                          ? copy.soldOut
                          : pendingId === product._id
                            ? copy.adding
                            : copy.addToCart}
                      </Button>
                    </div>
                  );
                })}
              </div>

              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(nextPage) => updateFilter('page', nextPage)}
              />
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        side="left"
        title={copy.filterCollection}
      >
        {filterSidebarContent}
      </Drawer>
    </div>
  );
}
