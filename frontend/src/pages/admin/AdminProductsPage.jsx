import ProductImages from '../../components/admin/ProductImages.jsx';
import { ImageSizeGuide } from '../../components/admin/ImageSizeGuide.jsx';
import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useSearchParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Download, ExternalLink, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Input,
  Pagination,
  SelectDropdown,
} from '../../components/common/index.js';
import {
  useCreateAdminProductMutation,
  useDeleteAdminProductMutation,
  useGetAdminCategoriesQuery,
  useGetAdminProductsQuery,
  useUpdateAdminProductMutation,
} from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function deriveCategoryCode(category) {
  const raw = (category?.slug || category?.name || 'PRD')
    .replace(/^leather-/i, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
  return (raw.slice(0, 3) || 'PRD').padEnd(3, 'X');
}

function generateNextSku(allProducts, categories, categoryId) {
  const cat = categories.find((c) => c._id === categoryId);
  const prefix = cat ? `TG-${deriveCategoryCode(cat)}-` : 'TG-';

  let maxNum = 0;
  for (const prod of allProducts) {
    for (const v of prod?.variants || []) {
      const sku = String(v?.sku || '').toUpperCase();
      if (!sku) continue;
      if (cat && !sku.startsWith(prefix)) continue;
      const match = sku.match(/(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export default function AdminProductsPage() {
  const [filters, setFilters] = useSearchParams();
  const q = filters.get('q') || '';
  const status = filters.get('status') || '';
  const page = Number(filters.get('page')) || 1;
  function filter(key, value) {
    const next = new URLSearchParams(filters);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setFilters(next, { replace: true });
  }
  const { action, id, openPage, back } = useActionPage();
  const [uploading, setUploading] = useState(false);
  const [skuTouched, setSkuTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewProduct, setPreviewProduct] = useState(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    category: '',
    leatherMaterial: 'Full-Grain Leather',
    description: '',
    sku: '',
    color: 'Ivory',
    size: 'One Size',
    regularPriceInr: 4999,
    sellingPriceInr: 3999,
    stock: 10,
    status: 'published',
  });

  const { data, isLoading } = useGetAdminProductsQuery({ q, status, page });
  const { data: allSkuData, isLoading: loadingSkus } = useGetAdminProductsQuery({
    page: 1,
    limit: 200,
  });
  const { data: catData } = useGetAdminCategoriesQuery();
  const [createProduct, { isLoading: creating }] = useCreateAdminProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdateAdminProductMutation();
  const [deleteProduct, { isLoading: deleting }] = useDeleteAdminProductMutation();

  const products = data?.data?.products || [];
  const allProductsForSku = useMemo(
    () => allSkuData?.data?.products || products,
    [allSkuData, products]
  );
  const pagination = data?.data?.pagination || { page: 1, totalPages: 1 };
  const categories = catData?.data?.categories || [];

  const editingProduct =
    action === 'edit' ? products.find((item) => String(item._id) === id) : null;
  const initializeCreate = () => {
    const nextSku = generateNextSku(allProductsForSku, categories, '');

    setSkuTouched(false);
    setUploading(false);
    setForm({
      name: '',
      slug: '',
      category: '',
      leatherMaterial: 'Full-Grain Leather',
      description: '',
      sku: nextSku,
      color: 'Ivory',
      size: 'One Size',
      regularPriceInr: 4999,
      sellingPriceInr: 3999,
      stock: 10,
      status: 'published',
    });
  };

  const initializeEdit = (product) => {
    const v = product?.variants?.[0] || {};

    setSkuTouched(true);
    setUploading(false);
    setForm({
      images: product.images || [],
      name: product?.name || '',
      slug: product?.slug || '',
      category: product?.category?._id || product?.category || '',
      leatherMaterial: product?.leatherMaterial || 'Full-Grain Leather',
      description: product?.description || '',
      sku: v.sku || '',
      color: v.color || 'Ivory',
      size: v.size || 'One Size',
      regularPriceInr: Math.round((v.regularPricePaise || 0) / 100),
      sellingPriceInr: Math.round((v.sellingPricePaise || 0) / 100),
      stock: v.stock ?? 0,
      status: product?.status || 'published',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (uploading || creating || updating) return;
    const finalSku = (
      form.sku?.trim() || generateNextSku(allProductsForSku, categories, form.category)
    ).toUpperCase();
    const firstVariant = editingProduct?.variants?.[0] || {};
    const payload = {
      images: form.images || [],
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: form.category,
      leatherMaterial: form.leatherMaterial,
      description: form.description || form.name,
      status: form.status,
      variants: [
        {
          ...firstVariant,
          sku: finalSku,
          color: form.color,
          size: form.size,
          regularPricePaise: Math.round(Number(form.regularPriceInr) * 100),
          sellingPricePaise: Math.round(Number(form.sellingPriceInr) * 100),
          stock: Number(form.stock),
        },
        ...(editingProduct?.variants?.slice(1) || []),
      ],
    };

    try {
      if (editingProduct) {
        await updateProduct({ id: editingProduct._id, ...payload }).unwrap();
        toast.success(`Product updated (${finalSku})`);
      } else {
        await createProduct(payload).unwrap();
        toast.success(`Product created (${finalSku})`);
      }
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save product');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget._id).unwrap();
      toast.success('Product deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to delete product');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPreviewProduct(row)}
            title="Preview image"
            className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-beige-200 bg-ivory-50 p-1 transition-transform hover:scale-105"
          >
            <img
              src={resolveLeatherImage(row)}
              alt={row.name}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          </button>
          <div className="min-w-0">
            <p className="truncate font-semibold text-espresso-900">{row.name}</p>
            <p className="text-xs text-espresso-700">{row.category?.name || 'Uncategorized'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Selling Price',
      render: (row) => formatInr(row.variants?.[0]?.sellingPricePaise),
    },
    {
      key: 'stock',
      header: 'Total Stock',
      render: (row) =>
        (row.variants || []).reduce((sum, v) => sum + Math.max(0, v.stock - v.reservedStock), 0),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          variant={
            row.status === 'published' ? 'sage' : row.status === 'archived' ? 'danger' : 'tan'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openPage('view', row._id)}
            title="View product"
            aria-label={`View ${row.name}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openPage('edit', row._id)}
            title="Edit product"
            aria-label={`Edit ${row.name}`}
            className="rounded-lg p-1.5 text-espresso-800 hover:bg-beige-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete product"
            aria-label={`Delete ${row.name}`}
            className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const preparingSku = action === 'add' && loadingSkus;
  usePageDraft(preparingSku ? null : action, id, editingProduct, (record) =>
    record ? initializeEdit(record) : initializeCreate()
  );
  if (preparingSku) return <RecordUnavailable loading back={back} />;
  if (action === 'edit' && !editingProduct)
    return <RecordUnavailable loading={isLoading} back={back} />;
  const viewTarget = products.find((item) => String(item._id) === id);
  if (action === 'view' && !viewTarget)
    return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'add' || action === 'edit')
    return (
      <ActionPage
        onBack={back}
        disabled={uploading || creating || updating}
        title={editingProduct ? 'Edit Leather Product' : 'Add Leather Product'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <ProductImages
            key={editingProduct?._id || 'new'}
            images={form.images || []}
            fallbackImage={editingProduct ? resolveLeatherImage(editingProduct) : ''}
            busy={uploading || creating || updating}
            onBusy={setUploading}
            onChange={(images) => setForm((prev) => ({ ...prev, images }))}
          />
          {editingProduct?.variants?.some((v) => v.images?.length) && (
            <p className="text-xs text-stone-600">
              Existing variant photos take priority on the product page and in the bag.
            </p>
          )}
          <Input
            label="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <SelectDropdown
            label="Category"
            value={form.category}
            onChange={(e) => {
              const nextCatId = e.target.value;
              setForm((prev) => ({
                ...prev,
                category: nextCatId,
                sku: skuTouched
                  ? prev.sku
                  : generateNextSku(allProductsForSku, categories, nextCatId),
              }));
            }}
            placeholder="Select category"
            options={categories.map((c) => ({ value: c._id, label: c.name }))}
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Variant SKU (Auto-Generated)"
              value={form.sku}
              onChange={(e) => {
                setSkuTouched(true);
                setForm({ ...form, sku: e.target.value });
              }}
              placeholder="TG-BAG-001"
              required
            />
            <Input
              label="Leather Material"
              value={form.leatherMaterial}
              onChange={(e) => setForm({ ...form, leatherMaterial: e.target.value })}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Regular (₹)"
              type="number"
              value={form.regularPriceInr}
              onChange={(e) => setForm({ ...form, regularPriceInr: e.target.value })}
            />
            <Input
              label="Selling (₹)"
              type="number"
              value={form.sellingPriceInr}
              onChange={(e) => setForm({ ...form, sellingPriceInr: e.target.value })}
            />
            <Input
              label="Stock"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </div>
          <SelectDropdown
            label="Publication Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={[
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Draft' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              disabled={uploading || creating || updating}
              onClick={() => {
                back();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={uploading}
              variant="primary"
              isLoading={creating || updating}
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </ActionPage>
    );

  if (action === 'view')
    return (
      <ActionPage onBack={back} title={viewTarget?.name || 'Product Details'}>
        {viewTarget && (
          <div className="space-y-4 text-sm text-espresso-800">
            <ImageSizeGuide kind="product" />
            <div className="flex gap-4">
              <img
                src={resolveLeatherImage(viewTarget)}
                alt={viewTarget.name}
                className="h-24 w-24 shrink-0 rounded-xl border border-beige-200 bg-ivory-50 object-contain p-2"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-leather-600">
                  {viewTarget.category?.name || 'Uncategorized'}
                </p>
                <p className="font-semibold text-espresso-900">{viewTarget.name}</p>
                <p className="text-xs text-espresso-700">
                  Material: {viewTarget.leatherMaterial || 'Full-Grain Leather'}
                </p>
                <p className="text-xs text-espresso-700">
                  SKU: {viewTarget.variants?.[0]?.sku || '—'} • Stock:{' '}
                  {(viewTarget.variants || []).reduce(
                    (sum, v) => sum + Math.max(0, v.stock - v.reservedStock),
                    0
                  )}
                </p>
                <p className="font-semibold text-espresso-900">
                  {formatInr(viewTarget.variants?.[0]?.sellingPricePaise)}
                </p>
              </div>
            </div>
            {viewTarget.description && (
              <p className="rounded-xl bg-beige-100/60 p-3 text-xs leading-relaxed text-espresso-700">
                {viewTarget.description}
              </p>
            )}
            <div className="flex items-center justify-between pt-2">
              <a
                href={`/product/${viewTarget.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-leather-600 hover:underline"
              >
                Open on Storefront
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    openPage('edit', viewTarget._id);
                  }}
                >
                  Edit
                </Button>
                <Button variant="primary" size="sm" onClick={() => back()}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </ActionPage>
    );

  return (
    <div className="space-y-6">
      <SeoHead title="Products — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Products</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Manage leather products, variant SKUs, pricing, and publication status.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              exportToCsv('tummala-products.csv', products, [
                { key: 'name', label: 'Name' },
                { key: 'slug', label: 'Slug' },
                { key: 'status', label: 'Status' },
              ])
            }
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="primary" size="sm" onClick={() => openPage('add')}>
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="w-64">
          <Input
            value={q}
            onChange={(e) => {
              filter('q', e.target.value);
            }}
            placeholder="Search name or SKU..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={status}
            onChange={(e) => {
              filter('status', e.target.value);
            }}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Draft' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={products}
        isLoading={isLoading}
        emptyTitle="No products found"
        emptyDescription="Add your first leather product to populate the catalog."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={(n) => filter('page', n)}
      />

      <Dialog
        open={Boolean(previewProduct)}
        onClose={() => setPreviewProduct(null)}
        title={previewProduct?.name || 'Image Preview'}
      >
        {previewProduct && (
          <div className="space-y-4">
            <div className="flex aspect-square max-h-80 w-full items-center justify-center overflow-hidden rounded-2xl border border-beige-200 bg-ivory-50 p-4">
              <img
                src={resolveLeatherImage(previewProduct)}
                alt={previewProduct.name}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-espresso-700">
              <span>
                {previewProduct.category?.name || 'Uncategorized'} •{' '}
                {previewProduct.variants?.[0]?.sku || '—'}
              </span>
              <span className="text-sm font-semibold text-espresso-900">
                {formatInr(previewProduct.variants?.[0]?.sellingPricePaise)}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const prodId = previewProduct._id;
                  setPreviewProduct(null);
                  openPage('view', prodId);
                }}
              >
                Full Details
              </Button>
              <Button variant="primary" size="sm" onClick={() => setPreviewProduct(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Delete"
        description={`Delete "${deleteTarget?.name}" permanently?`}
      >
        <div className="flex justify-end gap-2 pt-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={deleting} onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
