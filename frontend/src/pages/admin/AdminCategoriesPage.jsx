import ShowroomImageField from '../../components/admin/ShowroomImageField.jsx';
import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Eye,
  GripVertical,
  Package,
  Pencil,
  Plus,
  Power,
  Star,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Button,
  Dialog,
  Input,
  SelectDropdown,
} from '../../components/common/index.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';
import {
  useCreateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminCategoriesQuery,
  useGetAdminProductsQuery,
  useReorderAdminCategoriesMutation,
  useUpdateAdminCategoryMutation,
} from '../../features/admin/adminApi.js';

function buildHierarchyList(categories) {
  const byId = new Map(categories.map((c) => [String(c._id), c]));
  const getDepth = (cat, seen = new Set()) => {
    const pId = cat.parentCategory ? String(cat.parentCategory?._id || cat.parentCategory) : null;
    if (!pId || !byId.has(pId) || seen.has(pId)) return 0;
    seen.add(pId);
    return 1 + getDepth(byId.get(pId), seen);
  };
  const getPath = (cat, seen = new Set()) => {
    const pId = cat.parentCategory ? String(cat.parentCategory?._id || cat.parentCategory) : null;
    if (!pId || !byId.has(pId) || seen.has(pId)) return cat.name;
    seen.add(pId);
    return `${getPath(byId.get(pId), seen)} › ${cat.name}`;
  };

  return categories.map((cat) => ({
    ...cat,
    depth: getDepth(cat),
    hierarchyPath: getPath(cat),
  }));
}

export default function AdminCategoriesPage() {
  const { action, id, openPage, back } = useActionPage();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [previewCategory, setPreviewCategory] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [icon, setIcon] = useState('');
  const [parentCategory, setParentCategory] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoCanonicalUrl, setSeoCanonicalUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useGetAdminCategoriesQuery();
  const [createCategory, { isLoading: creating }] = useCreateAdminCategoryMutation();
  const [updateCategory, { isLoading: updating }] = useUpdateAdminCategoryMutation();
  const [deleteCategory, { isLoading: deleting }] = useDeleteAdminCategoryMutation();
  const [reorderCategories] = useReorderAdminCategoriesMutation();

  const busy = uploading || creating || updating;
  const rawCategories = data?.data?.categories || [];
  const categories = useMemo(() => buildHierarchyList(rawCategories), [rawCategories]);
  const visibleCategories = useMemo(
    () => (showArchived ? categories : categories.filter((c) => !c.isArchived)),
    [categories, showArchived]
  );

  const editing = action === 'edit' ? categories.find((item) => String(item._id) === id) : null;
  const viewing = action === 'view' ? categories.find((item) => String(item._id) === id) : null;
  const { data: categoryProductsData, isLoading: loadingCategoryProducts } =
    useGetAdminProductsQuery(
      { category: viewing?._id, limit: 100 },
      { skip: !viewing?._id }
    );
  const categoryProducts = categoryProductsData?.data?.products || [];

  const initializeCreate = () => {
    setImageUrl('');
    setBannerUrl('');
    setIcon('');
    setUploading(false);
    setName('');
    setSlug('');
    setDescription('');
    setParentCategory('');
    setSortOrder(categories.length);
    setIsActive(true);
    setIsFeatured(false);
    setIsArchived(false);
    setSeoTitle('');
    setSeoDescription('');
    setSeoCanonicalUrl('');
  };

  const initializeEdit = (cat) => {
    setImageUrl(cat.image?.url || cat.imageUrl || '');
    setBannerUrl(cat.bannerUrl || '');
    setIcon(cat.icon || '');
    setUploading(false);
    setName(cat.name || '');
    setSlug(cat.slug || '');
    setDescription(cat.description || '');
    setParentCategory(cat.parentCategory ? String(cat.parentCategory?._id || cat.parentCategory) : '');
    setSortOrder(Number(cat.sortOrder || 0));
    setIsActive(cat.isActive !== false);
    setIsFeatured(Boolean(cat.isFeatured));
    setIsArchived(Boolean(cat.isArchived));
    setSeoTitle(cat.seo?.title || '');
    setSeoDescription(cat.seo?.description || '');
    setSeoCanonicalUrl(cat.seo?.canonicalUrl || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (busy) return;
    const computedSlug = (slug.trim() || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const payload = {
      image:
        imageUrl && imageUrl === editing?.image?.url ? editing.image : { url: imageUrl, alt: name },
      ...(editing?.imageUrl || imageUrl ? { imageUrl } : {}),
      bannerUrl: bannerUrl.trim(),
      icon: icon.trim(),
      name,
      slug: computedSlug,
      description,
      parentCategory: parentCategory || null,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      isFeatured,
      isArchived,
      seo: {
        title: seoTitle.trim(),
        description: seoDescription.trim(),
        canonicalUrl: seoCanonicalUrl.trim(),
      },
    };
    try {
      if (editing) {
        await updateCategory({ id: editing._id, ...payload }).unwrap();
        toast.success('Category updated');
      } else {
        await createCategory(payload).unwrap();
        toast.success('Category created');
      }
      back();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save category');
    }
  };

  const handleToggle = async (cat) => {
    try {
      await updateCategory({ id: cat._id, isActive: !cat.isActive }).unwrap();
      toast.success(`${cat.name} ${cat.isActive ? 'deactivated' : 'activated'}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update status');
    }
  };

  const handleArchiveToggle = async (cat) => {
    const nextArchived = !cat.isArchived;
    try {
      await updateCategory({
        id: cat._id,
        isArchived: nextArchived,
        ...(nextArchived ? { isActive: false } : {}),
      }).unwrap();
      toast.success(nextArchived ? `${cat.name} archived` : `${cat.name} restored`);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update archive state');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if ((deleteTarget.productCount || 0) > 0 && !reassignTo) {
      toast.error('Please select a category to reassign existing products before deleting');
      return;
    }
    try {
      await deleteCategory({ id: deleteTarget._id, reassignTo }).unwrap();
      toast.success('Category deleted');
      setDeleteTarget(null);
      setReassignTo('');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete category');
    }
  };

  const handleDropOnRow = async (targetId) => {
    if (!draggedId || String(draggedId) === String(targetId)) {
      setDraggedId(null);
      return;
    }
    const list = [...visibleCategories];
    const fromIdx = list.findIndex((c) => String(c._id) === String(draggedId));
    const toIdx = list.findIndex((c) => String(c._id) === String(targetId));
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      return;
    }
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setDraggedId(null);

    try {
      await reorderCategories(
        list.map((c, idx) => ({ id: c._id, sortOrder: idx + 1 }))
      ).unwrap();
      toast.success('Category display order updated');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save category order');
    }
  };

  usePageDraft(action, id, editing, (record) =>
    record ? initializeEdit(record) : initializeCreate()
  );

  if (action === 'edit' && !editing) return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'view' && !viewing) return <RecordUnavailable loading={isLoading} back={back} />;

  if (action === 'view' && viewing) {
    const parentCat = viewing.parentCategory
      ? categories.find(
          (c) => String(c._id) === String(viewing.parentCategory?._id || viewing.parentCategory)
        )
      : null;

    return (
      <ActionPage
        onBack={back}
        title={`Category: ${viewing.name}`}
        description="Complete category details, SEO metadata, and all products assigned to this category."
        actions={
          <Button variant="primary" size="sm" onClick={() => openPage('edit', viewing._id)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit Category
          </Button>
        }
      >
        <div className="space-y-6">
          {/* Category Overview */}
          <div className="grid gap-6 rounded-2xl border border-beige-200 bg-white p-6 md:grid-cols-12">
            <div className="space-y-3 md:col-span-4">
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-beige-200 bg-ivory-50 p-4">
                <img
                  src={resolveLeatherImage(viewing)}
                  alt={viewing.name}
                  className="h-full w-full object-contain"
                />
              </div>
              {viewing.bannerUrl && (
                <div className="overflow-hidden rounded-xl border border-beige-200 bg-ivory-50">
                  <p className="border-b border-beige-200 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-espresso-700">
                    Category Banner
                  </p>
                  <img
                    src={viewing.bannerUrl}
                    alt={`${viewing.name} banner`}
                    className="h-28 w-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="space-y-4 md:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                {viewing.icon && <span className="text-xl">{viewing.icon}</span>}
                <h2 className="text-xl font-semibold text-espresso-900">{viewing.name}</h2>
                {viewing.isArchived ? (
                  <Badge variant="danger">Archived</Badge>
                ) : (
                  <Badge variant={viewing.isActive !== false ? 'sage' : 'danger'}>
                    {viewing.isActive !== false ? 'Active' : 'Inactive'}
                  </Badge>
                )}
                {viewing.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    <Star className="h-3 w-3" />
                    Featured
                  </span>
                )}
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-beige-200 bg-ivory-50/70 px-4 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-espresso-600">
                    Slug
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold text-espresso-900">
                    {viewing.slug || '—'}
                  </dd>
                </div>
                <div className="rounded-xl border border-beige-200 bg-ivory-50/70 px-4 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-espresso-600">
                    Hierarchy / Parent
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-espresso-900">
                    {parentCat ? `${parentCat.name} › ${viewing.name}` : 'Top-Level Category'}
                  </dd>
                </div>
                <div className="rounded-xl border border-beige-200 bg-ivory-50/70 px-4 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-espresso-600">
                    Display Order
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-espresso-900">
                    {Number(viewing.sortOrder ?? 0) + 1}
                  </dd>
                </div>
                <div className="rounded-xl border border-beige-200 bg-ivory-50/70 px-4 py-2.5">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-espresso-600">
                    Products Count
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-espresso-900">
                    {viewing.productCount ?? categoryProducts.length} total (
                    {viewing.activeProductCount ??
                      categoryProducts.filter((p) => p.status === 'published').length}{' '}
                    active)
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-beige-200 bg-ivory-50/70 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-espresso-600">
                  Description
                </p>
                <p className="mt-1 text-sm text-espresso-800">
                  {viewing.description || 'No description added.'}
                </p>
              </div>

              <div className="rounded-xl border border-beige-200 bg-ivory-50/70 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-espresso-600">
                  SEO Metadata
                </p>
                <div className="mt-1.5 space-y-1 text-xs text-espresso-800">
                  <p>
                    <span className="font-semibold">Title:</span> {viewing.seo?.title || '—'}
                  </p>
                  <p>
                    <span className="font-semibold">Description:</span>{' '}
                    {viewing.seo?.description || '—'}
                  </p>
                  <p>
                    <span className="font-semibold">Canonical URL:</span>{' '}
                    {viewing.seo?.canonicalUrl || '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Products in this Category */}
          <div className="rounded-2xl border border-beige-200 bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-beige-200 pb-3">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-leather-600" />
                <h3 className="text-lg font-semibold text-espresso-900">
                  Products in {viewing.name} ({categoryProducts.length})
                </h3>
              </div>
              <Link to="/admin/products">
                <Button variant="secondary" size="sm">
                  Manage All Products
                </Button>
              </Link>
            </div>

            {loadingCategoryProducts ? (
              <p className="py-6 text-center text-sm text-espresso-700">Loading products...</p>
            ) : categoryProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-espresso-700">
                No products assigned to this category yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-beige-200 bg-ivory-50 text-xs uppercase tracking-wider text-espresso-700">
                    <tr>
                      <th className="px-3 py-2.5">Product</th>
                      <th className="px-3 py-2.5">Variants</th>
                      <th className="px-3 py-2.5">Price</th>
                      <th className="px-3 py-2.5">Stock</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-100">
                    {categoryProducts.map((product) => {
                      const variants = product.variants || [];
                      const firstPrice = variants[0]?.sellingPricePaise;
                      const totalStock = variants.reduce(
                        (sum, v) => sum + Math.max(0, (v.stock || 0) - (v.reservedStock || 0)),
                        0
                      );
                      return (
                        <tr key={product._id} className="hover:bg-ivory-50/70">
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={resolveLeatherImage(product)}
                                alt={product.name}
                                className="h-10 w-10 rounded-lg border border-beige-200 bg-ivory-50 object-contain p-1"
                              />
                              <div>
                                <p className="font-medium text-espresso-900">
                                  {product.name?.replace('[DEV SAMPLE] ', '')}
                                </p>
                                <p className="font-mono text-[11px] text-espresso-600">
                                  {product.productCode || variants[0]?.sku || product.slug}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-espresso-700">
                            {variants.length} variant{variants.length === 1 ? '' : 's'}
                          </td>
                          <td className="px-3 py-2.5 text-xs font-semibold text-espresso-900">
                            {typeof firstPrice === 'number'
                              ? `₹${Math.round(firstPrice / 100).toLocaleString('en-IN')}`
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-espresso-800">{totalStock}</td>
                          <td className="px-3 py-2.5">
                            <Badge variant={product.status === 'published' ? 'sage' : 'danger'}>
                              {product.status || 'draft'}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <Link
                              to={`/admin/products?action=edit&id=${product._id}`}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-leather-700 hover:bg-beige-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </ActionPage>
    );
  }

  if (action === 'add' || action === 'edit') {
    const parentOptions = [
      { value: '', label: 'None (Top-Level Category)' },
      ...categories
        .filter((c) => !editing || String(c._id) !== String(editing._id))
        .map((c) => ({
          value: c._id,
          label: `${'— '.repeat(c.depth)}${c.name}`,
        })),
    ];

    return (
      <ActionPage
        disabled={busy}
        onBack={back}
        title={editing ? `Edit Category: ${editing.name}` : 'Create Category'}
        description="Configure hierarchy, images, banner, display order, visibility, and SEO."
      >
        <form onSubmit={handleSave} className="grid items-start gap-6 md:grid-cols-2">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <ShowroomImageField
              key={editing?._id || 'new'}
              label="Category Image"
              kind="category"
              value={imageUrl}
              onChange={setImageUrl}
              onBusy={setUploading}
            />
            {!imageUrl && (editing || name.trim()) && (
              <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-ivory-50/70 p-3">
                <img
                  src={resolveLeatherImage(editing || { name })}
                  alt={name || 'Category preview'}
                  className="h-20 w-20 shrink-0 rounded-lg border border-stone-200 bg-white object-contain p-1.5"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-espresso-900">
                    Current Storefront Preview
                  </p>
                  <p className="truncate text-xs text-espresso-700">
                    {resolveLeatherImage(editing || { name })}
                  </p>
                </div>
              </div>
            )}

            <ShowroomImageField
              key={`${editing?._id || 'new'}-banner`}
              label="Category Banner Image (Optional)"
              kind="category"
              value={bannerUrl}
              onChange={setBannerUrl}
              onBusy={setUploading}
            />

            <div className="space-y-3 rounded-xl border border-beige-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso-700">
                Category SEO Settings
              </p>
              <Input
                label="SEO Title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="e.g. Handcrafted Leather Bags | Tummala Atelier"
              />
              <Input
                label="SEO Meta Description"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="150-160 character summary for search engines"
              />
              <Input
                label="Canonical URL"
                value={seoCanonicalUrl}
                onChange={(e) => setSeoCanonicalUrl(e.target.value)}
                placeholder="https://tummalagroup.com/shop?category=..."
              />
            </div>
          </fieldset>

          <div className="min-w-0 space-y-4 md:sticky md:top-20">
            <Input
              label="Category Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Category Slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-generated-from-name"
            />
            <SelectDropdown
              label="Parent Category"
              value={parentCategory}
              onChange={(e) => setParentCategory(e.target.value)}
              options={parentOptions}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Display Order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
              <Input
                label="Category Icon (Emoji / Name)"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="e.g. 👜 or briefcase"
              />
            </div>
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="space-y-2 rounded-xl border border-beige-200 p-3 text-sm text-espresso-800">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-beige-300"
                />
                Active in storefront navigation & shop filters
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-beige-300"
                />
                Featured category
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isArchived}
                  onChange={(e) => setIsArchived(e.target.checked)}
                  className="h-4 w-4 rounded border-beige-300"
                />
                Archived (hidden from storefront)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button disabled={busy} variant="secondary" onClick={back}>
                Cancel
              </Button>
              <Button
                disabled={busy}
                type="submit"
                variant="primary"
                isLoading={creating || updating}
              >
                {editing ? 'Save Changes' : 'Create'}
              </Button>
            </div>
          </div>
        </form>
      </ActionPage>
    );
  }

  return (
    <div className="space-y-5">
      <SeoHead title="Categories — Tummala Admin" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Categories & Subcategories</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Drag rows to reorder display sequence. Changes sync automatically with storefront navigation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-espresso-800">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 rounded border-beige-300"
            />
            Show Archived
          </label>
          <Button variant="primary" size="sm" onClick={() => openPage('add')}>
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        </div>
      </div>

      {/* Drag-and-drop Hierarchical Table */}
      <div className="overflow-x-auto rounded-2xl border border-beige-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-beige-200 bg-beige-50/70 text-xs uppercase tracking-wider text-espresso-700">
            <tr>
              <th className="w-10 px-3 py-3">Order</th>
              <th className="px-3 py-3">Image</th>
              <th className="px-3 py-3">Category / Hierarchy</th>
              <th className="px-3 py-3">Slug</th>
              <th className="px-3 py-3">Products</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige-100">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-espresso-600">
                  Loading categories...
                </td>
              </tr>
            ) : visibleCategories.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-espresso-600">
                  No categories found.
                </td>
              </tr>
            ) : (
              visibleCategories.map((cat, idx) => (
                <tr
                  key={cat._id}
                  draggable
                  onDragStart={() => setDraggedId(cat._id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnRow(cat._id)}
                  className={`transition-colors hover:bg-beige-50/60 ${
                    String(draggedId) === String(cat._id) ? 'opacity-50' : ''
                  }`}
                >
                  <td className="px-3 py-3 text-espresso-500">
                    <div className="flex cursor-grab items-center gap-1" title="Drag to reorder">
                      <GripVertical className="h-4 w-4" />
                      <span className="text-xs font-medium">{idx + 1}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setPreviewCategory(cat)}
                      title="Preview category image"
                      className="h-11 w-11 overflow-hidden rounded-xl border border-beige-200 bg-ivory-50 p-1 transition-transform hover:scale-105"
                    >
                      <img
                        src={resolveLeatherImage(cat)}
                        alt={cat.name}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      {cat.icon && <span className="text-base">{cat.icon}</span>}
                      <div>
                        <p className="font-semibold text-espresso-900">
                          {'— '.repeat(cat.depth)}
                          {cat.name}
                        </p>
                        {cat.depth > 0 && (
                          <p className="text-xs text-espresso-600">{cat.hierarchyPath}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-espresso-700">{cat.slug}</td>
                  <td className="px-3 py-3 text-xs">
                    <span className="font-semibold text-espresso-900">{cat.productCount || 0}</span>{' '}
                    <span className="text-espresso-600">
                      ({cat.activeProductCount || 0} active)
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {cat.isArchived ? (
                        <Badge variant="danger">Archived</Badge>
                      ) : (
                        <Badge variant={cat.isActive ? 'sage' : 'danger'}>
                          {cat.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      )}
                      {cat.isFeatured && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          <Star className="h-2.5 w-2.5" />
                          Featured
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openPage('view', cat._id)}
                        title="View Category Details & Products"
                        aria-label={`View ${cat.name}`}
                        className="rounded-lg p-1.5 text-espresso-800 hover:bg-beige-100"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openPage('edit', cat._id)}
                        title="Edit"
                        aria-label={`Edit ${cat.name}`}
                        className="rounded-lg p-1.5 text-espresso-800 hover:bg-beige-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(cat)}
                        title={cat.isActive ? 'Deactivate' : 'Activate'}
                        aria-label={`Toggle ${cat.name}`}
                        className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchiveToggle(cat)}
                        title={cat.isArchived ? 'Restore' : 'Archive'}
                        aria-label={`Archive ${cat.name}`}
                        className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReassignTo('');
                          setDeleteTarget(cat);
                        }}
                        title="Delete"
                        aria-label={`Delete ${cat.name}`}
                        className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Category Preview Modal */}
      <Dialog
        open={Boolean(previewCategory)}
        onClose={() => setPreviewCategory(null)}
        title={previewCategory?.name || 'Category Preview'}
      >
        {previewCategory && (
          <div className="space-y-4">
            <div className="flex aspect-square max-h-80 w-full items-center justify-center overflow-hidden rounded-2xl border border-beige-200 bg-ivory-50 p-4">
              <img
                src={resolveLeatherImage(previewCategory)}
                alt={previewCategory.name}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-espresso-700">
              <span>
                Slug: {previewCategory.slug} • Products: {previewCategory.productCount || 0}
              </span>
              <Badge variant={previewCategory.isActive ? 'sage' : 'danger'}>
                {previewCategory.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const catId = previewCategory._id;
                  setPreviewCategory(null);
                  openPage('edit', catId);
                }}
              >
                Edit Category
              </Button>
              <Button variant="primary" size="sm" onClick={() => setPreviewCategory(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Delete Confirmation with Mandatory Product Reassignment */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setReassignTo('');
        }}
        title="Delete Category"
        description={
          (deleteTarget?.productCount || 0) > 0
            ? `"${deleteTarget?.name}" has ${deleteTarget.productCount} assigned product(s). Reassign them to another category before deleting.`
            : `Delete category "${deleteTarget?.name}" permanently?`
        }
      >
        {(deleteTarget?.productCount || 0) > 0 && (
          <div className="pt-2">
            <SelectDropdown
              label="Reassign Products To"
              value={reassignTo}
              onChange={(e) => setReassignTo(e.target.value)}
              placeholder="Select target category..."
              options={categories
                .filter((c) => String(c._id) !== String(deleteTarget?._id))
                .map((c) => ({ value: c._id, label: c.hierarchyPath }))}
              required
            />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-4">
          <Button
            variant="secondary"
            onClick={() => {
              setDeleteTarget(null);
              setReassignTo('');
            }}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={deleting}
            disabled={(deleteTarget?.productCount || 0) > 0 && !reassignTo}
            onClick={handleDelete}
          >
            {(deleteTarget?.productCount || 0) > 0 ? 'Reassign & Delete' : 'Delete'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
