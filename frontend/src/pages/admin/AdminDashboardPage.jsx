import { Link } from 'react-router-dom';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
  CheckCircle2,
  CreditCard,
  Download,
  IndianRupee,
  Package,
  Percent,
  RotateCcw,
  ShoppingBag,
  Tag,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Badge, Button, Card, DataTable } from '../../components/common/index.js';
import { useGetAdminOverviewQuery } from '../../features/admin/adminApi.js';
import { exportToCsv } from '../../utils/exportCsv.js';

const PIE_COLORS = ['#1E140F', '#8C5F44', '#C59B82', '#D6B5A5', '#654536', '#A8795C'];

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
}

function toYmd(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getPresetRange(preset) {
  const now = new Date();
  const today = toYmd(now);
  if (preset === 'today') return { from: today, to: today, period: 'daily' };
  if (preset === 'yesterday') {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const yStr = toYmd(y);
    return { from: yStr, to: yStr, period: 'daily' };
  }
  if (preset === 'last7') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { from: toYmd(d), to: today, period: 'daily' };
  }
  if (preset === 'last30') {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    return { from: toYmd(d), to: today, period: 'daily' };
  }
  if (preset === 'thisMonth') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: toYmd(start), to: today, period: 'daily' };
  }
  if (preset === 'lastMonth') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { from: toYmd(start), to: toYmd(end), period: 'daily' };
  }
  if (preset === 'thisYear') {
    const start = new Date(now.getFullYear(), 0, 1);
    return { from: toYmd(start), to: today, period: 'monthly' };
  }
  return { from: '', to: '', period: 'monthly' };
}

const GLOBAL_FILTERS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'thisYear', label: 'This Year' },
  { key: 'custom', label: 'Custom Date Range' },
];

const buildFallbackSalesSeries = (period) => {
  const now = new Date();
  const items = [];
  if (period === 'daily') {
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      items.push({ label: d.toISOString().slice(0, 10), revenueInr: 0, profitInr: 0, growthPct: 0 });
    }
  } else if (period === 'weekly') {
    for (let i = 5; i >= 0; i -= 1) {
      items.push({ label: `W-${i}`, revenueInr: 0, profitInr: 0, growthPct: 0 });
    }
  } else if (period === 'yearly') {
    for (let i = 2; i >= 0; i -= 1) {
      items.push({ label: String(now.getUTCFullYear() - i), revenueInr: 0, profitInr: 0, growthPct: 0 });
    }
  } else {
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      items.push({ label: d.toISOString().slice(0, 7), revenueInr: 0, profitInr: 0, growthPct: 0 });
    }
  }
  return items;
};

export default function AdminDashboardPage() {
  const [datePreset, setDatePreset] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [period, setPeriod] = useState('monthly');

  const applyPreset = (key) => {
    setDatePreset(key);
    if (key === 'custom') return;
    const range = getPresetRange(key);
    setFrom(range.from);
    setTo(range.to);
    setPeriod(range.period);
  };

  const { data, isLoading } = useGetAdminOverviewQuery({ from, to });
  const overview = data?.data || {};
  const kpis = overview.kpis || {};
  const rawSalesSeries = overview.salesByPeriod?.[period] || overview.salesTrend || [];
  const activeSalesSeries =
    rawSalesSeries.length > 0 ? rawSalesSeries : buildFallbackSalesSeries(period);
  const customerGrowthSeries =
    (overview.customerGrowth || []).length > 0
      ? overview.customerGrowth
      : buildFallbackSalesSeries('monthly').map((m) => ({ month: m.label, totalCustomers: 0 }));

  const totalPeriodRevenue = activeSalesSeries.reduce(
    (sum, item) => sum + Number(item.revenueInr || 0),
    0
  );
  const revenueGrowthPieData =
    totalPeriodRevenue > 0
      ? activeSalesSeries
          .filter((item) => Number(item.revenueInr || 0) > 0 || Number(item.growthPct || 0) !== 0)
          .map((item) => ({
            name: item.label,
            value: Math.max(1, Number(item.revenueInr || 0)),
            sharePct: Math.round((Number(item.revenueInr || 0) / totalPeriodRevenue) * 100),
            growthPct: Number(item.growthPct || 0),
          }))
      : [
          {
            name: 'No Revenue Yet',
            value: 100,
            sharePct: 0,
            growthPct: Number(kpis.salesGrowthPct ?? 0),
          },
        ];

  const primaryCards = [
    {
      to: '/admin/payments?status=captured',
      label: 'Total Revenue',
      value: formatInr(kpis.totalCapturedRevenuePaise),
      sub: `Net: ${formatInr(kpis.netRevenuePaise)}`,
      icon: IndianRupee,
      highlight: true,
    },
    {
      to: '/admin/orders',
      label: 'Total Sales (Units)',
      value: `${kpis.totalSalesUnits ?? 0}`,
      sub: `Growth: ${kpis.salesGrowthPct >= 0 ? '+' : ''}${kpis.salesGrowthPct ?? 0}%`,
      icon: TrendingUp,
    },
    {
      to: '/admin/orders',
      label: 'Total Orders',
      value: kpis.totalOrders ?? 0,
      sub: `AOV: ${formatInr(kpis.averageOrderValuePaise)}`,
      icon: ShoppingBag,
    },
    {
      to: '/admin/customers',
      label: 'Total Customers',
      value: kpis.totalCustomers ?? 0,
      sub: `${kpis.newCustomersCount ?? 0} New • ${kpis.returningCustomersCount ?? 0} Returning`,
      icon: Users,
    },
    {
      to: '/admin/products',
      label: 'Total Products',
      value: kpis.totalProducts ?? 0,
      sub: `${kpis.lowStockCount ?? 0} Low • ${kpis.outOfStockCount ?? 0} Out of Stock`,
      icon: Package,
    },
    {
      to: '/admin/payments',
      label: 'Estimated Profit',
      value: formatInr(kpis.estimatedProfitPaise),
      sub: `Discounts: ${formatInr(kpis.totalDiscountsPaise)}`,
      icon: Banknote,
    },
    {
      to: '/admin/coupons',
      label: 'Total Discounts',
      value: formatInr(kpis.totalDiscountsPaise),
      sub: 'Across non-cancelled orders',
      icon: Tag,
    },
    {
      to: '/admin/orders',
      label: 'Average Order Value',
      value: formatInr(kpis.averageOrderValuePaise),
      sub: `Sales Growth: ${kpis.salesGrowthPct >= 0 ? '+' : ''}${kpis.salesGrowthPct ?? 0}%`,
      icon: Percent,
    },
  ];

  const statusPipeline = [
    { to: '/admin/orders?status=pending', label: 'Pending Orders', value: kpis.pendingOrders ?? 0, icon: Package },
    { to: '/admin/orders?status=confirmed', label: 'Confirmed Orders', value: kpis.confirmedOrders ?? 0, icon: CheckCircle2 },
    { to: '/admin/orders?status=shipped', label: 'Shipped Orders', value: kpis.shippedOrders ?? 0, icon: Truck },
    { to: '/admin/orders?status=delivered', label: 'Delivered Orders', value: kpis.deliveredOrders ?? 0, icon: CheckCircle2 },
    { to: '/admin/orders?status=cancelled', label: 'Cancelled Orders', value: kpis.cancelledOrders ?? 0, icon: XCircle },
    {
      to: '/admin/returns',
      label: 'Returned & Refunded',
      value: `${kpis.returnRequestsCount ?? 0} / ${kpis.refundsCount ?? 0}`,
      icon: RotateCcw,
    },
    {
      to: '/admin/payments',
      label: 'Payments (OK / Failed)',
      value: `${kpis.successfulPaymentsCount ?? 0} / ${kpis.failedPaymentsCount ?? 0}`,
      icon: CreditCard,
    },
    {
      to: '/admin/customers',
      label: 'New / Returning Users',
      value: `${kpis.newCustomersCount ?? 0} / ${kpis.returningCustomersCount ?? 0}`,
      icon: UserCheck,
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

  const categoryChartData =
    (overview.topSellingCategories || []).length > 0
      ? overview.topSellingCategories
      : (overview.categoryPerformance || []).map((c) => ({
          category: c.category,
          revenueInr: c.products,
        }));

  return (
    <div className="space-y-6">
      <SeoHead title="Admin Dashboard — Tummala Group" />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Dashboard Overview</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportRecent}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Global Date Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-beige-200 bg-ivory-50 p-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-1.5">
          {GLOBAL_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => applyPreset(f.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                datePreset === f.key
                  ? 'bg-espresso-900 text-ivory-50'
                  : 'bg-beige-100/70 text-espresso-700 hover:bg-beige-200/70 hover:text-espresso-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {(datePreset === 'custom' || from || to) && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setDatePreset('custom');
                setFrom(e.target.value);
              }}
              aria-label="From date"
              className="rounded-xl border border-beige-200 bg-white px-3 py-1.5 text-xs text-espresso-900"
            />
            <span className="text-xs text-espresso-600">to</span>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setDatePreset('custom');
                setTo(e.target.value);
              }}
              aria-label="To date"
              className="rounded-xl border border-beige-200 bg-white px-3 py-1.5 text-xs text-espresso-900"
            />
          </div>
        )}
      </div>

      {/* Primary Revenue, Sales, Orders, Customers, Products, Profit & Discount Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {primaryCards.map((card) => {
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
                className={`mt-1 text-xs font-medium ${
                  card.highlight ? 'text-ivory-100' : 'text-espresso-800'
                }`}
              >
                {card.label}
              </p>
              {card.sub && (
                <p
                  className={`mt-0.5 text-[11px] ${
                    card.highlight ? 'text-ivory-200/80' : 'text-espresso-600'
                  }`}
                >
                  {card.sub}
                </p>
              )}
            </Link>
          );
        })}
      </div>

      {/* Order Pipeline, Returns/Refunds, Payments & Customer Breakdown */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statusPipeline.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center justify-between rounded-2xl border border-beige-200 bg-ivory-50 px-4 py-3 text-espresso-900 transition-colors hover:border-leather-400 hover:no-underline"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-beige-100 text-leather-600">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-espresso-700">{item.label}</span>
              </div>
              <span className="font-serif text-lg font-semibold text-espresso-900">
                {isLoading ? '…' : item.value}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Interactive Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 1. Daily / Weekly / Monthly / Yearly Sales + Revenue & Profit Analysis */}
        <Card className="p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-espresso-900">
                Sales, Revenue &amp; Profit Analysis (INR)
              </h2>
              <p className="text-xs text-espresso-600">
                Switch between Daily, Weekly, Monthly, and Yearly sales performance.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full border border-beige-200 bg-beige-100/70 p-1">
              {[
                { key: 'daily', label: 'Daily' },
                { key: 'weekly', label: 'Weekly' },
                { key: 'monthly', label: 'Monthly' },
                { key: 'yearly', label: 'Yearly' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPeriod(tab.key)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    period === tab.key
                      ? 'bg-espresso-900 text-ivory-50'
                      : 'text-espresso-700 hover:text-espresso-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeSalesSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DED2" />
                <XAxis dataKey="label" stroke="#3D281F" fontSize={11} />
                <YAxis
                  stroke="#3D281F"
                  fontSize={11}
                  width={54}
                  domain={[0, 'auto']}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="revenueInr"
                  name="Revenue (₹)"
                  stroke="#3D281F"
                  fill="#E8D5C4"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#3D281F' }}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="profitInr"
                  name="Est. Profit (₹)"
                  stroke="#8C5F44"
                  fill="#C59B82"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#8C5F44' }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 2. Revenue Growth % Pie Chart */}
        <Card className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-espresso-900">Revenue Growth (%)</h2>
            <Badge variant={kpis.salesGrowthPct >= 0 ? 'sage' : 'danger'}>
              {kpis.salesGrowthPct >= 0 ? '+' : ''}
              {kpis.salesGrowthPct ?? 0}% Latest
            </Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueGrowthPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={revenueGrowthPieData.length > 1 ? 2 : 0}
                  stroke="#FAF7F2"
                  label={({ name, payload }) =>
                    `${name}: ${payload?.growthPct >= 0 ? '+' : ''}${payload?.growthPct ?? 0}%`
                  }
                >
                  {revenueGrowthPieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(_val, name, props) => [
                    `${props?.payload?.growthPct >= 0 ? '+' : ''}${props?.payload?.growthPct ?? 0}% (${props?.payload?.sharePct ?? 0}% share)`,
                    name,
                  ]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 3. Order Status Distribution */}
        <Card className="p-6 lg:col-span-4">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">Order Status Distribution</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overview.orderDistribution || []}
                  dataKey="count"
                  nameKey="status"
                  outerRadius={76}
                  stroke="#FAF7F2"
                  label={({ name, value }) => `${String(name).replace(/_/g, ' ')}: ${value}`}
                >
                  {(overview.orderDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 4. Payment Method Distribution */}
        <Card className="p-6 lg:col-span-4">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">
            Payment Method Distribution
          </h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overview.paymentMethodDistribution || []}
                  dataKey="count"
                  nameKey="method"
                  innerRadius={38}
                  outerRadius={76}
                  stroke="#FAF7F2"
                  label={({ method, count }) => `${method}: ${count}`}
                >
                  {(overview.paymentMethodDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[(idx + 2) % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 5. Customer Growth Chart */}
        <Card className="p-6 lg:col-span-4">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">Customer Growth</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={customerGrowthSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DED2" />
                <XAxis dataKey="month" stroke="#3D281F" fontSize={11} />
                <YAxis stroke="#3D281F" fontSize={11} width={36} domain={[0, 'auto']} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="totalCustomers"
                  name="Total Customers"
                  stroke="#3D281F"
                  fill="#D6B5A5"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#3D281F' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 6. Category-wise Sales */}
        <Card className="p-6 lg:col-span-6">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">
            {(overview.topSellingCategories || []).length > 0
              ? 'Category-wise Sales (₹)'
              : 'Category Catalog Breakdown'}
          </h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <XAxis dataKey="category" stroke="#3D281F" fontSize={11} />
                <YAxis stroke="#3D281F" fontSize={11} />
                <Tooltip />
                <Bar
                  dataKey="revenueInr"
                  name={(overview.topSellingCategories || []).length > 0 ? 'Revenue (₹)' : 'Products'}
                  fill="#654536"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 7. Best-Selling Products */}
        <Card className="p-6 lg:col-span-6">
          <h2 className="mb-4 text-lg font-semibold text-espresso-900">
            Best-Selling Products (₹)
          </h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.topSellingProducts || []}>
                <XAxis dataKey="name" stroke="#3D281F" fontSize={11} />
                <YAxis stroke="#3D281F" fontSize={11} />
                <Tooltip />
                <Bar dataKey="revenueInr" name="Revenue (₹)" fill="#1E140F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Low Stock & Out-of-Stock Alerts + Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5">
          <h2 className="mb-3 flex items-center justify-between text-lg font-semibold text-espresso-900">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-pastel-terracotta" />
              Low-Stock &amp; Out-of-Stock
            </span>
            <Badge variant="danger">
              {kpis.lowStockCount ?? 0} Low • {kpis.outOfStockCount ?? 0} Out
            </Badge>
          </h2>
          {(overview.outOfStockProducts || []).length === 0 &&
          (overview.lowStockProducts || []).length === 0 ? (
            <p className="text-xs text-espresso-700">All variants are well stocked.</p>
          ) : (
            <ul className="divide-y divide-beige-200 text-xs">
              {[...(overview.outOfStockProducts || []), ...(overview.lowStockProducts || [])]
                .slice(0, 8)
                .map((item) => (
                  <li key={`${item.sku}-${item.available}`} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-espresso-900">{item.name}</p>
                      <p className="text-espresso-700">SKU: {item.sku}</p>
                    </div>
                    <Badge variant="danger">
                      {item.available === 0 ? 'Out of Stock' : `${item.available} left`}
                    </Badge>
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
