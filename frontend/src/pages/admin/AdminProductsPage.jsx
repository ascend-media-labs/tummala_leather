import { useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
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
} from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function AdminProductsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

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
  const { data: catData } = useGetAdminCategoriesQuery();
  const [createProduct, { isLoading: creating }] = useCreateAdminProductMutation();
  const [deleteProduct, { isLoading: deleting }] = useDeleteAdminProductMutation();

  const products = data?.data?.products || [];
  const pagination = data?.data?.pagination || { page: 1, totalPages: 1 };
  const categories = catData?.data?.categories || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createProduct({
        name: form.name,
        slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: form.category,
        leatherMaterial: form.leatherMaterial,
        description: form.description || form.name,
        status: form.status,
        variants: [
          {
            sku: form.sku.toUpperCase(),
            color: form.color,
            size: form.size,
            regularPricePaise: Math.round(Number(form.regularPriceInr) * 100),
            sellingPricePaise: Math.round(Number(form.sellingPriceInr) * 100),
            stock: Number(form.stock),
          },
        ],
      }).unwrap();
      toast.success('Product created');
      setCreateOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to create product');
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
        <div>
          <p className="font-semibold text-espresso-900">{row.name}</p>
          <p className="text-xs text-espresso-700">{row.category?.name || 'Uncategorized'}</p>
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
        <button
          type="button"
          onClick={() => setDeleteTarget(row)}
          aria-label={`Delete ${row.name}`}
          className="rounded-lg p-1.5 text-pastel-terracotta hover:bg-beige-100"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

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
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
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
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or SKU..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <SelectDropdown
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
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

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Add Leather Product">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input
            label="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <SelectDropdown
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            placeholder="Select category"
            options={categories.map((c) => ({ value: c._id, label: c.name }))}
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Variant SKU"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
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
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={creating}>
              Create Product
            </Button>
          </div>
        </form>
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
