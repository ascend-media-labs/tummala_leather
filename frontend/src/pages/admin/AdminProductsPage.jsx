import ProductImages from '../../components/admin/ProductImages.jsx';
import RichTextEditor from '../../components/admin/RichTextEditor.jsx';
import { ImageSizeGuide } from '../../components/admin/ImageSizeGuide.jsx';
import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useSearchParams } from 'react-router-dom';
import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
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
  useBulkImportAdminProductsMutation,
  useBulkUpdateAdminProductsMutation,
  useCreateAdminProductMutation,
  useDeleteAdminProductMutation,
  useDuplicateAdminProductMutation,
  useGetAdminCategoriesQuery,
  useGetAdminProductsQuery,
  useGetAdminSizeChartsQuery,
  useUpdateAdminProductMutation,
} from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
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

function parseCsvText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((ch === ',' || ch === '\t') && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]);
  return lines.slice(1).map((line) => {
    const vals = splitLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx] ?? '';
    });
    return row;
  });
}

const STATUS_OPTIONS = [
  { value: 'published', label: 'Active (Published)' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public (Catalog & Search)' },
  { value: 'catalog_only', label: 'Catalog Only' },
  { value: 'search_only', label: 'Search Only' },
  { value: 'hidden', label: 'Hidden (Direct Link Only)' },
];

const TAX_OPTIONS = [
  { value: '0', label: '0% (Tax Exempt)' },
  { value: '500', label: '5% GST' },
  { value: '1200', label: '12% GST' },
  { value: '1800', label: '18% GST (Leather Standard)' },
  { value: '2800', label: '28% GST' },
];

const EXPORT_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'productSku', label: 'Product SKU', getValue: (r) => r.productSku || r.variants?.[0]?.sku || '' },
  { key: 'slug', label: 'Slug' },
  { key: 'category', label: 'Category', getValue: (r) => r.category?.name || '' },
  { key: 'subcategory', label: 'Subcategory' },
  { key: 'brand', label: 'Brand' },
  {
    key: 'regularPriceInr',
    label: 'MRP (INR)',
    getValue: (r) => Math.round((r.variants?.[0]?.regularPricePaise || 0) / 100),
  },
  {
    key: 'sellingPriceInr',
    label: 'Selling Price (INR)',
    getValue: (r) => Math.round((r.variants?.[0]?.sellingPricePaise || 0) / 100),
  },
  {
    key: 'purchaseCostInr',
    label: 'Purchase Cost (INR)',
    getValue: (r) => Math.round((r.variants?.[0]?.purchaseCostPaise || 0) / 100),
  },
  {
    key: 'stock',
    label: 'Total Stock',
    getValue: (r) => (r.variants || []).reduce((sum, v) => sum + Number(v.stock || 0), 0),
  },
  { key: 'status', label: 'Status' },
  { key: 'visibility', label: 'Visibility' },
  { key: 'isFeatured', label: 'Featured', getValue: (r) => (r.isFeatured ? 'true' : 'false') },
  { key: 'isTrending', label: 'Trending', getValue: (r) => (r.isTrending ? 'true' : 'false') },
  { key: 'isNewArrival', label: 'New Arrival', getValue: (r) => (r.isNewArrival ? 'true' : 'false') },
  { key: 'isBestseller', label: 'Best Seller', getValue: (r) => (r.isBestseller ? 'true' : 'false') },
  {
    key: 'createdAt',
    label: 'Date Added',
    getValue: (r) => (r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : ''),
  },
];

const emptyVariant = (sku = '') => ({
  sku,
  color: 'Espresso',
  size: 'One Size',
  regularPriceInr: 4999,
  sellingPriceInr: 3999,
  purchaseCostInr: 2000,
  stock: 10,
  lowStockThreshold: 5,
  isActive: true,
});

export default function AdminProductsPage() {
  const [filters, setFilters] = useSearchParams();
  const q = filters.get('q') || '';
  const status = filters.get('status') || '';
  const categoryFilter = filters.get('category') || '';
  const subcategoryFilter = filters.get('subcategory') || '';
  const brandFilter = filters.get('brand') || '';
  const stockStatusFilter = filters.get('stockStatus') || '';
  const isFeaturedFilter = filters.get('isFeatured') || '';
  const minPriceFilter = filters.get('minPrice') || '';
  const maxPriceFilter = filters.get('maxPrice') || '';
  const minDiscountFilter = filters.get('minDiscount') || '';
  const maxDiscountFilter = filters.get('maxDiscount') || '';
  const fromFilter = filters.get('from') || '';
  const toFilter = filters.get('to') || '';
  const page = Number(filters.get('page')) || 1;

  function filter(key, value) {
    const next = new URLSearchParams(filters);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setFilters(next, { replace: true });
  }

  const { action, id, openPage, back } = useActionPage();
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [skuTouched, setSkuTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewProduct, setPreviewProduct] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const fileInputRef = useRef(null);

  const [bulkForm, setBulkForm] = useState({
    status: '',
    visibility: '',
    priceAction: '',
    priceValue: '',
    stockAction: '',
    stockValue: '',
  });

  const [form, setForm] = useState({
    images: [],
    name: '',
    productSku: '',
    slug: '',
    category: '',
    subcategory: '',
    brand: 'Tummala Atelier',
    leatherMaterial: 'Full-Grain Leather',
    shortDescription: '',
    description: '',
    videoUrl: '',
    taxRateBps: '1800',
    taxInclusive: true,
    sizeChart: '',
    weightGrams: 0,
    lengthCm: 0,
    widthCm: 0,
    heightCm: 0,
    tagsText: '',
    specifications: [{ key: 'Lining', value: 'Cotton Twill' }],
    isFeatured: false,
    isTrending: false,
    isNewArrival: false,
    isBestseller: false,
    visibility: 'public',
    status: 'published',
    seoTitle: '',
    seoDescription: '',
    seoCanonicalUrl: '',
    variants: [emptyVariant()],
  });

  const { data, isLoading } = useGetAdminProductsQuery({
    q,
    status,
    category: categoryFilter,
    subcategory: subcategoryFilter,
    brand: brandFilter,
    stockStatus: stockStatusFilter,
    isFeatured: isFeaturedFilter,
    minPrice: minPriceFilter,
    maxPrice: maxPriceFilter,
    minDiscount: minDiscountFilter,
    maxDiscount: maxDiscountFilter,
    from: fromFilter,
    to: toFilter,
    page,
  });
  const { data: allSkuData, isLoading: loadingSkus } = useGetAdminProductsQuery({
    page: 1,
    limit: 200,
  });
  const { data: catData } = useGetAdminCategoriesQuery();
  const { data: sizeChartData } = useGetAdminSizeChartsQuery();

  const [createProduct, { isLoading: creating }] = useCreateAdminProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdateAdminProductMutation();
  const [deleteProduct, { isLoading: deleting }] = useDeleteAdminProductMutation();
  const [duplicateProduct] = useDuplicateAdminProductMutation();
  const [bulkUpdateProducts, { isLoading: bulkUpdating }] = useBulkUpdateAdminProductsMutation();
  const [bulkImportProducts, { isLoading: bulkImporting }] = useBulkImportAdminProductsMutation();

  const products = data?.data?.products || [];
  const allProductsForSku = useMemo(
    () => allSkuData?.data?.products || products,
    [allSkuData, products]
  );
  const pagination = data?.data?.pagination || { page: 1, totalPages: 1 };
  const categories = catData?.data?.categories || [];
  const sizeCharts = sizeChartData?.data?.sizeCharts || [];

  const editingProduct =
    action === 'edit' ? products.find((item) => String(item._id) === id) : null;

  const initializeCreate = () => {
    const nextSku = generateNextSku(allProductsForSku, categories, '');
    setSkuTouched(false);
    setUploading(false);
    setForm({
      images: [],
      name: '',
      productSku: nextSku,
      slug: '',
      category: '',
      subcategory: '',
      brand: 'Tummala Atelier',
      leatherMaterial: 'Full-Grain Leather',
      shortDescription: '',
      description: '',
      videoUrl: '',
      taxRateBps: '1800',
      taxInclusive: true,
      sizeChart: '',
      weightGrams: 0,
      lengthCm: 0,
      widthCm: 0,
      heightCm: 0,
      tagsText: '',
      specifications: [{ key: 'Lining', value: 'Cotton Twill' }],
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      isBestseller: false,
      visibility: 'public',
      status: 'published',
      seoTitle: '',
      seoDescription: '',
      seoCanonicalUrl: '',
      variants: [emptyVariant(nextSku)],
    });
  };

  const initializeEdit = (product) => {
    setSkuTouched(true);
    setUploading(false);
    const mappedVariants = (product?.variants || []).map((v) => ({
      sku: v.sku || '',
      color: v.color || 'Espresso',
      size: v.size || 'One Size',
      regularPriceInr: Math.round((v.regularPricePaise || 0) / 100),
      sellingPriceInr: Math.round((v.sellingPricePaise || 0) / 100),
      purchaseCostInr: Math.round((v.purchaseCostPaise || 0) / 100),
      stock: v.stock ?? 0,
      lowStockThreshold: v.lowStockThreshold ?? 5,
      isActive: v.isActive !== false,
      reservedStock: v.reservedStock || 0,
      images: v.images || [],
    }));
    setForm({
      images: product.images || [],
      name: product?.name || '',
      productSku: product?.productSku || product?.variants?.[0]?.sku || '',
      slug: product?.slug || '',
      category: product?.category?._id || product?.category || '',
      subcategory: product?.subcategory || '',
      brand: product?.brand || 'Tummala Atelier',
      leatherMaterial: product?.leatherMaterial || 'Full-Grain Leather',
      shortDescription: product?.shortDescription || '',
      description: product?.description || '',
      videoUrl: product?.videoUrl || '',
      taxRateBps: String(product?.taxRateBps ?? 1800),
      taxInclusive: product?.taxInclusive !== false,
      sizeChart: product?.sizeChart?._id || product?.sizeChart || '',
      weightGrams: product?.weightGrams || 0,
      lengthCm: product?.dimensions?.lengthCm || 0,
      widthCm: product?.dimensions?.widthCm || 0,
      heightCm: product?.dimensions?.heightCm || 0,
      tagsText: (product?.tags || []).join(', '),
      specifications: product?.specifications?.length
        ? product.specifications
        : [{ key: 'Lining', value: 'Cotton Twill' }],
      isFeatured: Boolean(product?.isFeatured),
      isTrending: Boolean(product?.isTrending),
      isNewArrival: Boolean(product?.isNewArrival),
      isBestseller: Boolean(product?.isBestseller),
      visibility: product?.visibility || 'public',
      status: product?.status || 'published',
      seoTitle: product?.seo?.title || '',
      seoDescription: product?.seo?.description || '',
      seoCanonicalUrl: product?.seo?.canonicalUrl || '',
      variants: mappedVariants.length ? mappedVariants : [emptyVariant()],
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (uploading || creating || updating) return;
    const baseSku = (
      form.productSku?.trim() || generateNextSku(allProductsForSku, categories, form.category)
    ).toUpperCase();

    for (let idx = 0; idx < form.variants.length; idx += 1) {
      const v = form.variants[idx];
      const reg = Math.round(Number(v.regularPriceInr || 0) * 100);
      const sell = Math.round(Number(v.sellingPriceInr || 0) * 100);
      if (reg <= 0 || sell <= 0) {
        toast.error(`Variant ${idx + 1}: MRP and Selling Price must be greater than ₹0`);
        return;
      }
      if (sell === reg) {
        toast.error(`Variant ${idx + 1}: Selling Price and MRP cannot be equal`);
        return;
      }
      if (sell > reg) {
        toast.error(`Variant ${idx + 1}: Selling Price must always be less than MRP`);
        return;
      }
    }

    const cleanVariants = form.variants.map((v, idx) => {
      const reg = Math.round(Number(v.regularPriceInr || 0) * 100);
      const sell = Math.round(Number(v.sellingPriceInr || 0) * 100);
      return {
        sku: (v.sku?.trim() || `${baseSku}-${idx + 1}`).toUpperCase(),
        color: v.color || 'Espresso',
        size: v.size || 'One Size',
        regularPricePaise: reg,
        sellingPricePaise: sell,
        purchaseCostPaise: Math.round(Number(v.purchaseCostInr || 0) * 100),
        stock: Math.max(0, Math.round(Number(v.stock || 0))),
        lowStockThreshold: Math.max(0, Math.round(Number(v.lowStockThreshold ?? 5))),
        isActive: v.isActive !== false,
        reservedStock: v.reservedStock || 0,
        images: v.images || [],
      };
    });

    const v0 = cleanVariants[0] || {};
    const discountPercent =
      v0.regularPricePaise > 0
        ? Math.max(
            0,
            Math.round(((v0.regularPricePaise - v0.sellingPricePaise) / v0.regularPricePaise) * 100)
          )
        : 0;

    const payload = {
      images: form.images || [],
      name: form.name,
      productSku: baseSku,
      slug: (form.slug || form.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      category: form.category,
      subcategory: form.subcategory.trim(),
      brand: form.brand.trim() || 'Tummala Atelier',
      leatherMaterial: form.leatherMaterial,
      shortDescription: form.shortDescription.trim(),
      description: form.description || form.name,
      videoUrl: form.videoUrl.trim(),
      taxRateBps: Number(form.taxRateBps) || 1800,
      taxInclusive: Boolean(form.taxInclusive),
      sizeChart: form.sizeChart || undefined,
      weightGrams: Number(form.weightGrams) || 0,
      dimensions: {
        lengthCm: Number(form.lengthCm) || 0,
        widthCm: Number(form.widthCm) || 0,
        heightCm: Number(form.heightCm) || 0,
      },
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      specifications: form.specifications.filter((s) => s.key?.trim() && s.value?.trim()),
      discountPercent,
      isFeatured: Boolean(form.isFeatured),
      isTrending: Boolean(form.isTrending),
      isNewArrival: Boolean(form.isNewArrival),
      isBestseller: Boolean(form.isBestseller),
      visibility: form.visibility,
      status: form.status,
      seo: {
        title: form.seoTitle.trim(),
        description: form.seoDescription.trim(),
        canonicalUrl: form.seoCanonicalUrl.trim(),
      },
      variants: cleanVariants,
    };

    try {
      if (editingProduct) {
        await updateProduct({ id: editingProduct._id, ...payload }).unwrap();
        toast.success(`Product updated (${baseSku})`);
      } else {
        await createProduct(payload).unwrap();
        toast.success(`Product created (${baseSku})`);
      }
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to save product');
    }
  };

  const handleDuplicate = async (product) => {
    try {
      await duplicateProduct(product._id).unwrap();
      toast.success(`Duplicated "${product.name}"`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to duplicate product');
    }
  };

  const handleArchiveToggle = async (product) => {
    const nextStatus = product.status === 'archived' ? 'published' : 'archived';
    try {
      await updateProduct({ id: product._id, status: nextStatus }).unwrap();
      toast.success(nextStatus === 'archived' ? 'Product archived' : 'Product restored to active');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update status');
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

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    try {
      await bulkUpdateProducts({
        productIds: selectedIds,
        ...bulkForm,
      }).unwrap();
      toast.success(`Bulk updated ${selectedIds.length} product(s)`);
      setSelectedIds([]);
      setBulkModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Bulk update failed');
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (!parsed.length) {
      toast.error('No valid rows found in CSV');
      return;
    }
    setImportRows(parsed);
    setImportModalOpen(true);
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    try {
      const res = await bulkImportProducts({ rows: importRows }).unwrap();
      const info = res?.data;
      toast.success(`Imported ${info?.importedCount || 0} product(s)`);
      if (info?.errorCount) {
        toast.error(`${info.errorCount} row(s) had errors`);
      }
      setImportModalOpen(false);
      setImportRows([]);
    } catch (err) {
      toast.error(err?.data?.message || 'Import failed');
    }
  };

  const downloadSampleCsv = () => {
    exportToCsv('tummala-product-import-template.csv', [
      {
        name: 'Heritage Leather Messenger',
        sku: 'TG-BAG-901',
        category: categories[0]?.name || 'Laptop Bags',
        subcategory: 'Messenger',
        brand: 'Tummala Atelier',
        regularPriceInr: 7999,
        sellingPriceInr: 6499,
        purchaseCostInr: 3200,
        stock: 15,
        lowStockThreshold: 5,
        color: 'Cognac',
        size: '15 Inch',
        leatherMaterial: 'Full-Grain Buffalo Leather',
        shortDescription: 'Handcrafted messenger bag for daily work.',
        status: 'draft',
        isFeatured: 'true',
      },
    ]);
  };

  const toggleSelectAll = (checked) => {
    if (checked) setSelectedIds(products.map((p) => String(p._id)));
    else setSelectedIds([]);
  };

  const toggleSelectOne = (prodId) => {
    const strId = String(prodId);
    setSelectedIds((prev) =>
      prev.includes(strId) ? prev.filter((x) => x !== strId) : [...prev, strId]
    );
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
            <p className="text-xs text-espresso-700">
              {row.category?.name || 'Uncategorized'}
              {row.subcategory ? ` / ${row.subcategory}` : ''} • {row.variants?.[0]?.sku || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (row) => {
        const v0 = row.variants?.[0] || {};
        const disc =
          v0.regularPricePaise > v0.sellingPricePaise
            ? Math.round(((v0.regularPricePaise - v0.sellingPricePaise) / v0.regularPricePaise) * 100)
            : 0;
        return (
          <div>
            <p className="font-semibold text-espresso-900">{formatInr(v0.sellingPricePaise)}</p>
            {disc > 0 && (
              <p className="text-xs text-emerald-700">
                <span className="line-through text-espresso-500">{formatInr(v0.regularPricePaise)}</span>{' '}
                ({disc}% off)
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'stock',
      header: 'Stock',
      render: (row) => {
        const avail = (row.variants || []).reduce(
          (sum, v) => sum + Math.max(0, (v.stock || 0) - (v.reservedStock || 0)),
          0
        );
        const low = (row.variants || []).some((v) => v.stock <= (v.lowStockThreshold ?? 5));
        return (
          <span className={avail === 0 ? 'font-semibold text-red-700' : low ? 'font-semibold text-amber-700' : ''}>
            {avail} ({(row.variants || []).length} var)
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="space-y-1">
          <Badge
            variant={
              row.status === 'published' ? 'sage' : row.status === 'archived' ? 'danger' : 'tan'
            }
          >
            {row.status === 'published' ? 'Active' : row.status}
          </Badge>
          {row.isFeatured && (
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-leather-600">
              Featured
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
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
            onClick={() => handleDuplicate(row)}
            title="Duplicate product"
            aria-label={`Duplicate ${row.name}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleArchiveToggle(row)}
            title={row.status === 'archived' ? 'Restore product' : 'Archive product'}
            aria-label={`Archive ${row.name}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Archive className="h-4 w-4" />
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

  if (action === 'add' || action === 'edit') {
    const v0 = form.variants[0] || {};
    const computedDiscount =
      Number(v0.regularPriceInr) > 0
        ? Math.max(
            0,
            Math.round(
              ((Number(v0.regularPriceInr) - Number(v0.sellingPriceInr)) /
                Number(v0.regularPriceInr)) *
                100
            )
          )
        : 0;

    return (
      <ActionPage
        onBack={back}
        disabled={uploading || creating || updating}
        title={editingProduct ? `Edit: ${editingProduct.name}` : 'Add Leather Product'}
        description="Configure catalog details, rich description, variants, pricing, tax, shipping dimensions, and SEO."
      >
        <form onSubmit={handleSave} className="space-y-6">
          {/* Media */}
          <div className="space-y-3 rounded-xl border border-beige-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Product Images & Video
            </h3>
            <ProductImages
              key={editingProduct?._id || 'new'}
              images={form.images || []}
              fallbackImage={editingProduct ? resolveLeatherImage(editingProduct) : ''}
              busy={uploading || creating || updating}
              onBusy={setUploading}
              onChange={(images) => setForm((prev) => ({ ...prev, images }))}
            />
            <Input
              label="Product Video URL (MP4 / WebM / Embed)"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>

          {/* Core Identity & Descriptions */}
          <div className="space-y-3 rounded-xl border border-beige-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Basic Details & Descriptions
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Product Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Input
                label="Product Slug (URL)"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-generated-from-name"
              />
              <Input
                label="Product SKU (Auto-Generated)"
                value={form.productSku}
                onChange={(e) => {
                  setSkuTouched(true);
                  setForm({ ...form, productSku: e.target.value });
                }}
                required
              />
              <Input
                label="Brand"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
              <SelectDropdown
                label="Category"
                value={form.category}
                onChange={(e) => {
                  const nextCatId = e.target.value;
                  const nextSku = skuTouched
                    ? form.productSku
                    : generateNextSku(allProductsForSku, categories, nextCatId);
                  setForm((prev) => ({
                    ...prev,
                    category: nextCatId,
                    productSku: nextSku,
                    variants: prev.variants.map((v, i) =>
                      i === 0 && !skuTouched ? { ...v, sku: nextSku } : v
                    ),
                  }));
                }}
                placeholder="Select category"
                options={categories.map((c) => ({ value: c._id, label: c.name }))}
                required
              />
              <Input
                label="Subcategory"
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                placeholder="e.g. Weekenders, Bi-Fold, Messenger"
              />
            </div>

            <Input
              label="Short Description"
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              placeholder="Concise 1-2 line summary shown near product title"
            />

            <RichTextEditor
              label="Detailed Description"
              value={form.description}
              onChange={(html) => setForm((prev) => ({ ...prev, description: html }))}
            />
          </div>

          {/* Variants, Pricing & Inventory */}
          <div className="space-y-3 rounded-xl border border-beige-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                  Variants, Pricing & Inventory ({form.variants.length})
                </h3>
                <p className="text-xs text-espresso-600">
                  Primary variant discount: {computedDiscount}% off
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    variants: [
                      ...prev.variants,
                      emptyVariant(`${prev.productSku || 'TG-VAR'}-${prev.variants.length + 1}`),
                    ],
                  }))
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Variant
              </Button>
            </div>

            <div className="space-y-3">
              {form.variants.map((v, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-lg border border-beige-200 bg-beige-50/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-espresso-900">
                      Variant #{idx + 1}
                    </span>
                    {form.variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-4">
                    <Input
                      label="Variant SKU"
                      value={v.sku}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, sku: e.target.value } : item
                          ),
                        }))
                      }
                      required
                    />
                    <Input
                      label="Color"
                      value={v.color}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, color: e.target.value } : item
                          ),
                        }))
                      }
                    />
                    <Input
                      label="Size"
                      value={v.size}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, size: e.target.value } : item
                          ),
                        }))
                      }
                    />
                    <Input
                      label="Stock Qty"
                      type="number"
                      min={0}
                      value={v.stock}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, stock: e.target.value } : item
                          ),
                        }))
                      }
                    />
                    <Input
                      label="MRP (₹)"
                      type="number"
                      min={1}
                      value={v.regularPriceInr}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, regularPriceInr: e.target.value } : item
                          ),
                        }))
                      }
                    />
                    <div>
                      <Input
                        label="Selling Price (₹)"
                        type="number"
                        min={1}
                        value={v.sellingPriceInr}
                        error={
                          Number(v.sellingPriceInr) <= 0 || Number(v.regularPriceInr) <= 0
                            ? 'Both MRP and Selling Price must be greater than 0'
                            : Number(v.sellingPriceInr) === Number(v.regularPriceInr)
                              ? 'Selling Price and MRP cannot be equal'
                              : Number(v.sellingPriceInr) > Number(v.regularPriceInr)
                                ? 'Selling Price must always be less than MRP'
                                : ''
                        }
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.map((item, i) =>
                              i === idx ? { ...item, sellingPriceInr: e.target.value } : item
                            ),
                          }))
                        }
                      />
                    </div>
                    <Input
                      label="Purchase Cost (₹)"
                      type="number"
                      min={0}
                      value={v.purchaseCostInr}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, purchaseCostInr: e.target.value } : item
                          ),
                        }))
                      }
                    />
                    <Input
                      label="Min Stock Alert"
                      type="number"
                      min={0}
                      value={v.lowStockThreshold}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, lowStockThreshold: e.target.value } : item
                          ),
                        }))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Material, Specifications, Dimensions & Tax */}
          <div className="space-y-3 rounded-xl border border-beige-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Material, Specifications, Dimensions & Tax
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Leather Material"
                value={form.leatherMaterial}
                onChange={(e) => setForm({ ...form, leatherMaterial: e.target.value })}
                required
              />
              <SelectDropdown
                label="Tax Configuration"
                value={form.taxRateBps}
                onChange={(e) => setForm({ ...form, taxRateBps: e.target.value })}
                options={TAX_OPTIONS}
              />
              <SelectDropdown
                label="Size Chart"
                value={form.sizeChart}
                onChange={(e) => setForm({ ...form, sizeChart: e.target.value })}
                placeholder="None"
                options={[
                  { value: '', label: 'None' },
                  ...sizeCharts.map((sc) => ({ value: sc._id, label: sc.name })),
                ]}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <Input
                label="Weight (grams)"
                type="number"
                min={0}
                value={form.weightGrams}
                onChange={(e) => setForm({ ...form, weightGrams: e.target.value })}
              />
              <Input
                label="Length (cm)"
                type="number"
                min={0}
                value={form.lengthCm}
                onChange={(e) => setForm({ ...form, lengthCm: e.target.value })}
              />
              <Input
                label="Width (cm)"
                type="number"
                min={0}
                value={form.widthCm}
                onChange={(e) => setForm({ ...form, widthCm: e.target.value })}
              />
              <Input
                label="Height (cm)"
                type="number"
                min={0}
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
              />
            </div>

            <Input
              label="Product Tags (Comma-separated)"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="handmade, full-grain, travel, gift"
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-espresso-700">
                  Specifications
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      specifications: [...prev.specifications, { key: '', value: '' }],
                    }))
                  }
                >
                  + Spec
                </Button>
              </div>
              {form.specifications.map((spec, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <Input
                    placeholder="Key (e.g. Hardware)"
                    value={spec.key}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        specifications: prev.specifications.map((s, i) =>
                          i === idx ? { ...s, key: e.target.value } : s
                        ),
                      }))
                    }
                  />
                  <Input
                    placeholder="Value (e.g. Solid Brass)"
                    value={spec.value}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        specifications: prev.specifications.map((s, i) =>
                          i === idx ? { ...s, value: e.target.value } : s
                        ),
                      }))
                    }
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        specifications: prev.specifications.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    ×
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Merchandising Flags, Status & Visibility */}
          <div className="space-y-3 rounded-xl border border-beige-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Status, Visibility & Merchandising
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectDropdown
                label="Product Status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                options={STATUS_OPTIONS}
              />
              <SelectDropdown
                label="Product Visibility"
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                options={VISIBILITY_OPTIONS}
              />
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs text-espresso-900">
              {[
                { key: 'isFeatured', label: 'Featured Product' },
                { key: 'isTrending', label: 'Trending Product' },
                { key: 'isNewArrival', label: 'New Arrival' },
                { key: 'isBestseller', label: 'Best Seller' },
                { key: 'taxInclusive', label: 'Tax Inclusive Pricing' },
              ].map((flag) => (
                <label key={flag.key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(form[flag.key])}
                    onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                    className="h-4 w-4 rounded border-beige-300"
                  />
                  {flag.label}
                </label>
              ))}
            </div>
          </div>

          {/* SEO */}
          <div className="space-y-3 rounded-xl border border-beige-200 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
              Search Engine Optimization (SEO)
            </h3>
            <Input
              label="SEO Title"
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              placeholder="e.g. Handcrafted Full-Grain Leather Tote | Tummala Atelier"
            />
            <Input
              label="SEO Meta Description"
              value={form.seoDescription}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              placeholder="150-160 character summary for search engines"
            />
            <Input
              label="Canonical SEO URL"
              value={form.seoCanonicalUrl}
              onChange={(e) => setForm({ ...form, seoCanonicalUrl: e.target.value })}
              placeholder="https://tummalagroup.com/product/..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              disabled={uploading || creating || updating}
              onClick={() => back()}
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
  }

  if (action === 'view')
    return (
      <ActionPage onBack={back} title={viewTarget?.name || 'Product Details'}>
        {viewTarget && (
          <div className="space-y-6 text-sm text-espresso-800">
            {/* Images & Core Header */}
            <div className="grid gap-5 md:grid-cols-[220px_1fr]">
              <div className="space-y-2">
                <div className="overflow-hidden rounded-xl border border-beige-200 bg-ivory-50 p-2">
                  <img
                    src={resolveLeatherImage(viewTarget)}
                    alt={viewTarget.name}
                    className="h-44 w-full object-contain"
                  />
                </div>
                {Array.isArray(viewTarget.images) && viewTarget.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {viewTarget.images.map((img, i) => {
                      const src = typeof img === 'string' ? img : img?.url;
                      if (!src) return null;
                      return (
                        <img
                          key={i}
                          src={src}
                          alt={`${viewTarget.name} ${i + 1}`}
                          className="h-12 w-full rounded-lg border border-beige-200 bg-ivory-50 object-contain p-0.5"
                        />
                      );
                    })}
                  </div>
                )}
                {viewTarget.videoUrl && (
                  <a
                    href={viewTarget.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-leather-600 hover:underline"
                  >
                    Product Video <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="min-w-0 space-y-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-leather-600">
                    {viewTarget.category?.name || 'Uncategorized'}
                    {viewTarget.subcategory ? ` / ${viewTarget.subcategory}` : ''} •{' '}
                    {viewTarget.brand || 'Tummala Atelier'}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-semibold text-espresso-900">
                    {viewTarget.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-espresso-600">
                    Slug: <span className="font-mono">{viewTarget.slug || '—'}</span> • SKU:{' '}
                    <span className="font-mono font-medium text-espresso-900">
                      {viewTarget.productSku || viewTarget.variants?.[0]?.sku || '—'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={viewTarget.status === 'published' ? 'sage' : 'tan'}>
                    Status: {viewTarget.status || 'published'}
                  </Badge>
                  <Badge variant="tan">Visibility: {viewTarget.visibility || 'public'}</Badge>
                  <Badge variant="tan">
                    Material: {viewTarget.leatherMaterial || 'Full-Grain Leather'}
                  </Badge>
                  {viewTarget.isFeatured && <Badge variant="espresso">Featured</Badge>}
                  {viewTarget.isTrending && <Badge variant="espresso">Trending</Badge>}
                  {viewTarget.isNewArrival && <Badge variant="espresso">New Arrival</Badge>}
                  {viewTarget.isBestseller && <Badge variant="espresso">Bestseller</Badge>}
                </div>

                {Array.isArray(viewTarget.tags) && viewTarget.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-medium text-espresso-600">Tags:</span>
                    {viewTarget.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-beige-200 bg-beige-100/70 px-2 py-0.5 text-[11px] text-espresso-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {viewTarget.shortDescription && (
                  <div className="rounded-xl border border-beige-200 bg-ivory-50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-espresso-600">
                      Short Description
                    </p>
                    <p className="mt-1 text-xs text-espresso-900">{viewTarget.shortDescription}</p>
                  </div>
                )}

                {viewTarget.description && (
                  <div className="rounded-xl border border-beige-200 bg-beige-100/50 p-3">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-espresso-600">
                      Full Description
                    </p>
                    <div
                      className="text-xs leading-relaxed text-espresso-800"
                      dangerouslySetInnerHTML={{ __html: viewTarget.description }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Variants & Pricing Table */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Variants, Pricing &amp; Inventory ({(viewTarget.variants || []).length})
              </h3>
              <div className="overflow-x-auto rounded-xl border border-beige-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-beige-100/80 text-[11px] uppercase tracking-wider text-espresso-700">
                    <tr>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Color</th>
                      <th className="px-3 py-2">Size</th>
                      <th className="px-3 py-2">MRP</th>
                      <th className="px-3 py-2">Selling Price</th>
                      <th className="px-3 py-2">Purchase Cost</th>
                      <th className="px-3 py-2">Stock</th>
                      <th className="px-3 py-2">Min Alert</th>
                      <th className="px-3 py-2">Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-200 bg-white">
                    {(viewTarget.variants || []).map((v, idx) => (
                      <tr key={v.sku || idx}>
                        <td className="px-3 py-2 font-mono font-medium text-espresso-900">
                          {v.sku || '—'}
                        </td>
                        <td className="px-3 py-2">{v.color || '—'}</td>
                        <td className="px-3 py-2">{v.size || '—'}</td>
                        <td className="px-3 py-2 text-espresso-600">
                          {formatInr(v.regularPricePaise)}
                        </td>
                        <td className="px-3 py-2 font-semibold text-espresso-900">
                          {formatInr(v.sellingPricePaise)}
                        </td>
                        <td className="px-3 py-2 text-espresso-700">
                          {v.purchaseCostPaise ? formatInr(v.purchaseCostPaise) : '—'}
                        </td>
                        <td className="px-3 py-2 font-medium">
                          {v.stock ?? 0}
                          {v.reservedStock ? ` (${v.reservedStock} res.)` : ''}
                        </td>
                        <td className="px-3 py-2">{v.lowStockThreshold ?? 5}</td>
                        <td className="px-3 py-2">
                          <Badge variant={v.isActive !== false ? 'sage' : 'danger'}>
                            {v.isActive !== false ? 'Yes' : 'No'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tax, Dimensions & Specifications */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-beige-200 bg-ivory-50 p-3.5 text-xs">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-espresso-600">
                  Tax, Shipping &amp; Size Chart
                </p>
                <dl className="grid grid-cols-2 gap-y-1.5">
                  <dt className="text-espresso-600">GST / Tax Rate</dt>
                  <dd className="font-medium text-espresso-900">
                    {((viewTarget.taxRateBps ?? 1800) / 100).toFixed(0)}% (
                    {viewTarget.taxInclusive !== false ? 'Inclusive' : 'Exclusive'})
                  </dd>
                  <dt className="text-espresso-600">Weight</dt>
                  <dd className="font-medium text-espresso-900">
                    {viewTarget.weightGrams ? `${viewTarget.weightGrams} g` : '—'}
                  </dd>
                  <dt className="text-espresso-600">Dimensions (L×W×H)</dt>
                  <dd className="font-medium text-espresso-900">
                    {viewTarget.dimensions?.lengthCm ||
                    viewTarget.dimensions?.widthCm ||
                    viewTarget.dimensions?.heightCm
                      ? `${viewTarget.dimensions?.lengthCm || 0} × ${viewTarget.dimensions?.widthCm || 0} × ${viewTarget.dimensions?.heightCm || 0} cm`
                      : '—'}
                  </dd>
                  <dt className="text-espresso-600">Size Chart</dt>
                  <dd className="font-medium text-espresso-900">
                    {viewTarget.sizeChart?.name ||
                      sizeCharts.find((sc) => String(sc._id) === String(viewTarget.sizeChart))
                        ?.name ||
                      'None'}
                  </dd>
                </dl>
              </div>

              <div className="rounded-xl border border-beige-200 bg-ivory-50 p-3.5 text-xs">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-espresso-600">
                  SEO Settings
                </p>
                <dl className="space-y-1.5">
                  <div>
                    <dt className="text-espresso-600">SEO Title</dt>
                    <dd className="font-medium text-espresso-900">
                      {viewTarget.seo?.title || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-espresso-600">Canonical URL</dt>
                    <dd className="break-all font-mono text-espresso-900">
                      {viewTarget.seo?.canonicalUrl || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-espresso-600">Meta Description</dt>
                    <dd className="text-espresso-800">{viewTarget.seo?.description || '—'}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {Array.isArray(viewTarget.specifications) && viewTarget.specifications.length > 0 && (
              <div className="rounded-xl border border-beige-200 bg-ivory-50 p-3.5 text-xs">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-espresso-600">
                  Specifications
                </p>
                <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                  {viewTarget.specifications.map((spec, idx) => (
                    <div key={idx} className="flex justify-between gap-2 border-b border-beige-200/70 pb-1">
                      <dt className="text-espresso-600">{spec.key}</dt>
                      <dd className="font-medium text-espresso-900">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-200 pt-3">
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
                <Button variant="secondary" size="sm" onClick={() => handleDuplicate(viewTarget)}>
                  <Copy className="h-3.5 w-3.5" />
                  Duplicate
                </Button>
                <Button variant="secondary" size="sm" onClick={() => openPage('edit', viewTarget._id)}>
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
    <div className="space-y-4">
      <SeoHead title="Products — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Products</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Manage leather products, variants, pricing, bulk imports, and SEO.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button variant="secondary" size="sm" onClick={downloadSampleCsv}>
            Sample CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Bulk Import
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToCsv('tummala-products.csv', products, EXPORT_COLUMNS)}
            disabled={!products.length}
          >
            <Download className="h-4 w-4" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToExcel('tummala-products.xls', products, EXPORT_COLUMNS)}
            disabled={!products.length}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel
          </Button>
          <Button variant="primary" size="sm" onClick={() => openPage('add')}>
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Primary Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-beige-200 bg-white p-3">
        <div className="min-w-[220px] flex-1">
          <Input
            value={q}
            onChange={(e) => filter('q', e.target.value)}
            placeholder="Search name, SKU, brand, or slug..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={status}
            onChange={(e) => filter('status', e.target.value)}
            options={[{ value: '', label: 'All Statuses' }, ...STATUS_OPTIONS]}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={categoryFilter}
            onChange={(e) => filter('category', e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((c) => ({ value: c._id, label: c.name })),
            ]}
          />
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowMoreFilters((prev) => !prev)}
        >
          <Filter className="h-4 w-4" />
          {showMoreFilters ? 'Hide Filters' : 'More Filters'}
        </Button>
      </div>

      {/* All 8 Product Filters Panel */}
      {showMoreFilters && (
        <div className="grid gap-3 rounded-xl border border-beige-200 bg-beige-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Subcategory"
            value={subcategoryFilter}
            onChange={(e) => filter('subcategory', e.target.value)}
            placeholder="e.g. Weekenders"
          />
          <Input
            label="Brand"
            value={brandFilter}
            onChange={(e) => filter('brand', e.target.value)}
            placeholder="e.g. Tummala Atelier"
          />
          <SelectDropdown
            label="Stock Availability"
            value={stockStatusFilter}
            onChange={(e) => filter('stockStatus', e.target.value)}
            options={[
              { value: '', label: 'All Stock Levels' },
              { value: 'in_stock', label: 'In Stock' },
              { value: 'low_stock', label: 'Low Stock' },
              { value: 'out_of_stock', label: 'Out of Stock' },
            ]}
          />
          <SelectDropdown
            label="Featured"
            value={isFeaturedFilter}
            onChange={(e) => filter('isFeatured', e.target.value)}
            options={[
              { value: '', label: 'All Products' },
              { value: 'true', label: 'Featured Only' },
              { value: 'false', label: 'Non-Featured' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Min Price ₹"
              type="number"
              value={minPriceFilter}
              onChange={(e) => filter('minPrice', e.target.value)}
              placeholder="0"
            />
            <Input
              label="Max Price ₹"
              type="number"
              value={maxPriceFilter}
              onChange={(e) => filter('maxPrice', e.target.value)}
              placeholder="50000"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Min Disc %"
              type="number"
              value={minDiscountFilter}
              onChange={(e) => filter('minDiscount', e.target.value)}
              placeholder="0"
            />
            <Input
              label="Max Disc %"
              type="number"
              value={maxDiscountFilter}
              onChange={(e) => filter('maxDiscount', e.target.value)}
              placeholder="90"
            />
          </div>
          <Input
            label="Added From"
            type="date"
            value={fromFilter}
            onChange={(e) => filter('from', e.target.value)}
          />
          <Input
            label="Added To"
            type="date"
            value={toFilter}
            onChange={(e) => filter('to', e.target.value)}
          />
          <div className="sm:col-span-2 lg:col-span-4">
            <Button variant="secondary" size="sm" onClick={() => setFilters({}, { replace: true })}>
              Reset All Filters
            </Button>
          </div>
        </div>
      )}

      {/* Bulk Update Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-espresso-300 bg-beige-100 p-3 text-sm">
          <span className="font-semibold text-espresso-900">
            {selectedIds.length} product(s) selected
          </span>
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={() => setBulkModalOpen(true)}>
              Bulk Update Price / Stock / Status
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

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

      {/* Bulk Price, Inventory & Status Modal */}
      <Dialog
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title={`Bulk Update (${selectedIds.length} Products)`}
      >
        <form onSubmit={handleBulkSubmit} className="space-y-3">
          <SelectDropdown
            label="Set Status (Optional)"
            value={bulkForm.status}
            onChange={(e) => setBulkForm({ ...bulkForm, status: e.target.value })}
            options={[{ value: '', label: 'Keep Existing' }, ...STATUS_OPTIONS]}
          />
          <SelectDropdown
            label="Set Visibility (Optional)"
            value={bulkForm.visibility}
            onChange={(e) => setBulkForm({ ...bulkForm, visibility: e.target.value })}
            options={[{ value: '', label: 'Keep Existing' }, ...VISIBILITY_OPTIONS]}
          />
          <div className="grid grid-cols-2 gap-2">
            <SelectDropdown
              label="Price Adjustment"
              value={bulkForm.priceAction}
              onChange={(e) => setBulkForm({ ...bulkForm, priceAction: e.target.value })}
              options={[
                { value: '', label: 'No Price Change' },
                { value: 'percent_increase', label: 'Increase by %' },
                { value: 'percent_decrease', label: 'Decrease by %' },
                { value: 'set_selling_inr', label: 'Set Selling Price (₹)' },
              ]}
            />
            <Input
              label="Price Value"
              type="number"
              value={bulkForm.priceValue}
              onChange={(e) => setBulkForm({ ...bulkForm, priceValue: e.target.value })}
              placeholder="e.g. 10"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <SelectDropdown
              label="Stock Adjustment"
              value={bulkForm.stockAction}
              onChange={(e) => setBulkForm({ ...bulkForm, stockAction: e.target.value })}
              options={[
                { value: '', label: 'No Stock Change' },
                { value: 'add', label: 'Add Stock (+)' },
                { value: 'subtract', label: 'Subtract Stock (-)' },
                { value: 'set', label: 'Set Exact Stock' },
              ]}
            />
            <Input
              label="Stock Quantity"
              type="number"
              value={bulkForm.stockValue}
              onChange={(e) => setBulkForm({ ...bulkForm, stockValue: e.target.value })}
              placeholder="e.g. 5"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBulkModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={bulkUpdating}>
              Apply Bulk Update
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Bulk CSV Import Preview Modal */}
      <Dialog
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title={`Bulk Import Preview (${importRows.length} rows)`}
      >
        <div className="space-y-3 text-xs">
          <p className="text-espresso-700">
            Ready to import {importRows.length} product(s) into the catalog.
          </p>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-beige-200 p-2">
            {importRows.slice(0, 10).map((r, i) => (
              <div key={i} className="flex justify-between border-b border-beige-100 py-1.5">
                <span className="font-medium text-espresso-900">{r.name || r.Name || '—'}</span>
                <span className="text-espresso-600">
                  {r.sku || r.SKU || 'Auto SKU'} • ₹{r.sellingPriceInr || r.sellingPrice || '—'}
                </span>
              </div>
            ))}
            {importRows.length > 10 && (
              <p className="pt-1 text-center text-espresso-600">
                ...and {importRows.length - 10} more row(s)
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setImportModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" isLoading={bulkImporting} onClick={handleConfirmImport}>
              Import Products
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Image Preview Modal */}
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

      {/* Delete Confirmation Modal */}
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
