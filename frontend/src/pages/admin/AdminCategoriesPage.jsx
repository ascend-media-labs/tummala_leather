import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, DataTable, Dialog, Input } from '../../components/common/index.js';
import {
  useCreateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminCategoriesQuery,
} from '../../features/admin/adminApi.js';

export default function AdminCategoriesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const { data, isLoading } = useGetAdminCategoriesQuery();
  const [createCategory, { isLoading: creating }] = useCreateAdminCategoryMutation();
  const [deleteCategory] = useDeleteAdminCategoryMutation();

  const categories = data?.data?.categories || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createCategory({
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description,
      }).unwrap();
      toast.success('Category created');
      setName('');
      setDescription('');
      setModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to create category');
    }
  };

  const columns = [
    { key: 'name', header: 'Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'slug', header: 'Slug' },
    {
      key: 'isActive',
      header: 'Status',
      render: (r) => <Badge variant={r.isActive ? 'sage' : 'danger'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={() => deleteCategory(r._id)}
          aria-label={`Delete ${r.name}`}
          className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead title="Categories — Tummala Admin" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-espresso-900">Categories</h1>
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      <DataTable columns={columns} data={categories} isLoading={isLoading} emptyTitle="No categories" />

      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} title="Create Category">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Category Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={creating}>Save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
