import ShowroomImageField from '../../components/admin/ShowroomImageField.jsx';
import ActionPage, {
  useActionPage,
  usePageDraft,
  RecordUnavailable,
} from '../../components/common/ActionPage.jsx';
import { useState } from 'react';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Dialog, Input } from '../../components/common/index.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';
import {
  useCreateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminCategoriesQuery,
  useUpdateAdminCategoryMutation,
} from '../../features/admin/adminApi.js';

export default function AdminCategoriesPage() {
  const { action, id, openPage, back } = useActionPage();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewCategory, setPreviewCategory] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const { data, isLoading } = useGetAdminCategoriesQuery();
  const [createCategory, { isLoading: creating }] = useCreateAdminCategoryMutation();
  const [updateCategory, { isLoading: updating }] = useUpdateAdminCategoryMutation();
  const [deleteCategory, { isLoading: deleting }] = useDeleteAdminCategoryMutation();

  const busy = uploading || creating || updating;
  const categories = data?.data?.categories || [];

  const editing = action === 'edit' ? categories.find((item) => String(item._id) === id) : null;
  const initializeCreate = () => {
    setImageUrl('');
    setUploading(false);
    setName('');
    setDescription('');
    setIsActive(true);
  };

  const initializeEdit = (cat) => {
    setImageUrl(cat.image?.url || cat.imageUrl || '');
    setUploading(false);
    setName(cat.name || '');
    setDescription(cat.description || '');
    setIsActive(cat.isActive !== false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (busy) return;
    const payload = {
      image:
        imageUrl && imageUrl === editing?.image?.url ? editing.image : { url: imageUrl, alt: name },
      ...(editing?.imageUrl ? { imageUrl } : {}),
      name,
      slug: editing?.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description,
      isActive,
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

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory(deleteTarget._id).unwrap();
      toast.success('Category deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete category');
    }
  };

  const columns = [
    {
      key: 'image',
      header: 'Image',
      render: (cat) => {
        const src = resolveLeatherImage(cat);
        return (
          <button
            type="button"
            onClick={() => setPreviewCategory(cat)}
            title="Preview category image"
            className="h-12 w-12 overflow-hidden rounded-xl border border-beige-200 bg-ivory-50 p-1 transition-transform hover:scale-105"
          >
            <img
              src={src}
              alt={cat.name}
              className="h-full w-full object-contain"
              loading="lazy"
            />
          </button>
        );
      },
    },
    { key: 'name', header: 'Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'slug', header: 'Slug' },
    {
      key: 'isActive',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.isActive ? 'sage' : 'danger'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openPage('edit', r._id)}
            aria-label={`Edit ${r.name}`}
            className="rounded-lg p-1.5 text-espresso-800 hover:bg-beige-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleToggle(r)}
            aria-label={`Toggle ${r.name}`}
            className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
          >
            <Power className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            aria-label={`Delete ${r.name}`}
            className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  usePageDraft(action, id, editing, (record) =>
    record ? initializeEdit(record) : initializeCreate()
  );
  if (action === 'edit' && !editing) return <RecordUnavailable loading={isLoading} back={back} />;
  if (action === 'add' || action === 'edit')
    return (
      <ActionPage
        disabled={busy}
        onBack={back}
        title={editing ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSave} className="grid items-start gap-6 md:grid-cols-2">
          <fieldset disabled={busy} className="min-w-0 space-y-3">
            <ShowroomImageField
              key={editing?._id || 'new'}
              label="Category image URL"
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
                  <p className="mt-0.5 text-[11px] text-stone-600">
                    Default category photo shown until you upload or paste a custom image.
                  </p>
                </div>
              </div>
            )}
          </fieldset>
          <div className="min-w-0 space-y-4">
            <Input
              label="Category Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-espresso-800">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-beige-300"
              />
              Active in storefront
            </label>
            <div className="flex justify-end gap-2">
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

  return (
    <div className="space-y-6">
      <SeoHead title="Categories — Tummala Admin" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-espresso-900">Categories</h1>
        <Button variant="primary" size="sm" onClick={() => openPage('add')}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={categories}
        isLoading={isLoading}
        emptyTitle="No categories"
      />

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
              <span>Slug: {previewCategory.slug}</span>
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

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Delete"
        description={`Delete category "${deleteTarget?.name}"?`}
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
