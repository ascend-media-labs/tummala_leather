import { Link } from 'react-router-dom';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Download,
  IndianRupee,
  Package,
  RotateCcw,
  ShoppingBag,
  Users,
} from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card, DataTable } from '../../components/common/index.js';
import { useGetAdminOverviewQuery } from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

const PIE_COLORS = ['#010101', '#ffffff'];

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function AdminDashboardPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const { data, isLoading } = useGetAdminOverviewQuery({ from, to });
  const overview = data?.data || {};
  const kpis = overview.kpis || {};

  const kpiCards = [
    {
      to: '/admin/payments?status=captured',
      label: 'Total Captured Revenue',
      value: formatInr(kpis.totalCapturedRevenuePaise),
      icon: IndianRupee,
      highlight: true,
    },
    {
      to: '/admin/payments',
      label: 'Net Revenue (After Refunds)',
      value: formatInr(kpis.netRevenuePaise),
      icon: Banknote,
    },
    { to: '/admin/orders', label: 'Total Orders', value: kpis.totalOrders ?? 0, icon: Package },
    {
      to: '/admin/customers',
      label: 'Total Customers',
      value: kpis.totalCustomers ?? 0,
      icon: Users,
    },
    {
      to: '/admin/orders',
      label: 'Average Order Value',
      value: formatInr(kpis.averageOrderValuePaise),
      icon: ShoppingBag,
    },
    {
      to: '/admin/orders?status=pending',
      label: 'Pending Orders',
      value: kpis.pendingOrders ?? 0,
      icon: Package,
    },
    {
      to: '/admin/orders?status=delivered',
      label: 'Delivered Orders',
      value: kpis.deliveredOrders ?? 0,
      icon: Package,
    },
    {
      to: '/admin/inventory?stock=low',
      label: 'Low-Stock SKUs',
      value: kpis.lowStockCount ?? 0,
      icon: AlertTriangle,
    },
    {
      to: '/admin/returns',
      label: 'Return Requests',
      value: kpis.returnRequestsCount ?? 0,
      icon: RotateCcw,
    },
    {
      to: '/admin/refunds?status=processed',
      label: 'Refunds Processed',
      value: kpis.refundsCount ?? 0,
      icon: Banknote,
    },
  ];

  const recentColumns = [
    {
      key: 'orderNumber',
      header: 'Order',
      render: (row) => <span className="font-semibold">{row.orderNumber}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => row.user?.name || row.shippingAddress?.fullName || '—',
    },
    {
      key: 'total',
      header: 'Total',
      render: (row) => formatInr(row.pricing?.grandTotalPaise),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant="tan">{row.status.replace(/_/g, ' ')}</Badge>,
    },
  ];

  const handleExportRecent = () => {
    exportToCsv('tummala-recent-orders.csv', overview.recentOrders || [], [
      { key: 'orderNumber', label: 'Order Number' },
      { key: 'status', label: 'Status' },
      {
        key: 'grandTotal',
        label: 'Grand Total (INR)',
        getValue: (r) => Math.round((r.pricing?.grandTotalPaise || 0) / 100),
      },
      { key: 'createdAt', label: 'Created At' },
    ]);
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Admin Dashboard — Tummala Group" />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Live database-driven store metrics, revenue trends, and inventory alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="From date"
            className="rounded-xl border border-beige-200 bg-ivory-50 px-3 py-1.5 text-xs"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="To date"
            className="rounded-xl border border-beige-200 bg-ivory-50 px-3 py-1.5 text-xs"
          />
          <Button variant="secondary" size="sm" onClick={handleExportRecent}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* 10 Real DB-Driven KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`group block rounded-2xl border p-4 shadow-soft transition-shadow hover:shadow-card hover:no-underline focus-visible:ring-2 ${
                card.highlight
                  ? 'border-espresso-900 bg-espresso-900 text-ivory-50'
                  : 'border-beige-200 bg-ivory-50 text-espresso-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                    card.highlight
                      ? 'bg-ivory-50/15 text-ivory-50'
                      : 'bg-beige-100 text-leather-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  size={16}
                  className="opacity-50 group-hover:opacity-100"
                />
              </div>
              <p
                className={`mt-3 font-serif text-2xl font-semibold ${
                  card.highlight ? 'text-ivory-50' : 'text-espresso-900'
                }`}
              >
                {isLoading ? '…' : card.value}
              </p>
              <p
                className={`mt-1 text-[11px] font-medium ${
                  card.highlight ? 'text-ivory-200' : 'text-espresso-700'
                }`}
              >
                {card.label}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">Sales Trend (INR)</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview.salesTrend || []}>
                <XAxis dataKey="month" stroke="#010101" fontSize={11} />
                <YAxis stroke="#010101" fontSize={11} />
                <Tooltip cursor={false} itemStyle={{ color: '#010101' }} />
                <Area
                  type="monotone"
                  dataKey="revenueInr"
                  stroke="#010101"
                  fill="#ffffff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">Order Distribution</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overview.orderDistribution || []}
                  dataKey="count"
                  nameKey="status"
                  outerRadius={80}
                  stroke="#010101"
                  label={{ fill: '#010101' }}
                  labelLine={{ stroke: '#010101' }}
                >
                  {(overview.orderDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip cursor={false} itemStyle={{ color: '#010101' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-6">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">Category Performance</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.categoryPerformance || []}>
                <XAxis dataKey="category" stroke="#010101" fontSize={11} />
                <YAxis stroke="#010101" fontSize={11} />
                <Tooltip cursor={false} itemStyle={{ color: '#010101' }} />
                <Bar dataKey="products" fill="#010101" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-6">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">Top-Selling Products</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.topSellingProducts || []}>
                <XAxis dataKey="name" stroke="#010101" fontSize={11} />
                <YAxis stroke="#010101" fontSize={11} />
                <Tooltip cursor={false} itemStyle={{ color: '#010101' }} />
                <Bar dataKey="revenueInr" fill="#010101" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Low Stock Alerts & Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-espresso-900">
            <AlertTriangle className="h-4 w-4 text-pastel-terracotta" />
            Low-Stock Alerts
          </h2>
          {(overview.lowStockProducts || []).length === 0 ? (
            <p className="text-xs text-espresso-700">No low-stock variants right now.</p>
          ) : (
            <ul className="divide-y divide-beige-200 text-xs">
              {overview.lowStockProducts.map((item) => (
                <li key={item.sku} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold text-espresso-900">{item.name}</p>
                    <p className="text-espresso-700">SKU: {item.sku}</p>
                  </div>
                  <Badge variant="danger">{item.available} left</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="lg:col-span-7">
          <h2 className="mb-3 text-lg font-semibold text-espresso-900">Recent Orders</h2>
          <DataTable
            columns={recentColumns}
            data={overview.recentOrders || []}
            isLoading={isLoading}
            emptyTitle="No recent orders"
            emptyDescription="Orders will appear here as customers check out."
          />
        </div>
      </div>
    </div>
  );
}
