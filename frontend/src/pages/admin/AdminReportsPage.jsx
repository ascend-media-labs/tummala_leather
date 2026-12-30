import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  Printer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button, Input, SelectDropdown } from '../../components/common/index.js';
import {
  useGetAdminCategoriesQuery,
  useGetAdminProductsQuery,
  useGetAdminSalesReportsQuery,
} from '../../features/admin/adminApi.js';
import { exportToCsv, exportToExcel } from '../../utils/exportCsv.js';

function formatInr(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
}

function toYmd(d) {
  return new Date(d).toISOString().slice(0, 10);
}

function getPresetDates(preset) {
  const now = new Date();
  const today = toYmd(now);
  if (preset === 'today') return { from: today, to: today };
  if (preset === 'yesterday') {
    const y = new Date(now.getTime() - 86400000);
    return { from: toYmd(y), to: toYmd(y) };
  }
  if (preset === '7d') {
    return { from: toYmd(new Date(now.getTime() - 6 * 86400000)), to: today };
  }
  if (preset === '30d') {
    return { from: toYmd(new Date(now.getTime() - 29 * 86400000)), to: today };
  }
  if (preset === 'this_month') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    return { from: toYmd(start), to: today };
  }
  if (preset === 'last_month') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
    return { from: toYmd(start), to: toYmd(end) };
  }
  if (preset === 'this_year') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
    return { from: toYmd(start), to: today };
  }
  return { from: '', to: '' };
}

const REPORT_TYPES = [
  { value: 'pnl', label: 'Profit & Loss Statement' },
  { value: 'revenue', label: 'Revenue & Sales Summary' },
  { value: 'daily', label: 'Daily Sales Report' },
  { value: 'weekly', label: 'Weekly Sales Report' },
  { value: 'monthly', label: 'Monthly Sales Report' },
  { value: 'yearly', label: 'Yearly Sales Report' },
  { value: 'custom', label: 'Custom Date Range Sales' },
  { value: 'products', label: 'Product-wise Sales Report' },
  { value: 'categories', label: 'Category-wise Sales Report' },
  { value: 'customers', label: 'Customer-wise Sales Report' },
  { value: 'locations', label: 'Location-wise Sales Report' },
  { value: 'payments', label: 'Payment Report' },
  { value: 'orders', label: 'Order Report' },
  { value: 'inventory', label: 'Inventory Report' },
  { value: 'coupons', label: 'Coupon Utilization Report' },
  { value: 'tax', label: 'Tax & GST Report' },
  { value: 'shipping', label: 'Shipping Charges Report' },
  { value: 'cancellations', label: 'Cancellation Report' },
  { value: 'returns', label: 'Return & Refund Report' },
];

function GrowthPill({ pct }) {
  if (pct === undefined || pct === null) return null;
  const up = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
        up ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
      }`}
    >
      {up ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
      {up ? `+${pct}%` : `${pct}%`}
    </span>
  );
}

export default function AdminReportsPage() {
  const initialRange = getPresetDates('30d');
  const [preset, setPreset] = useState('30d');
  const [reportType, setReportType] = useState('pnl');
  const [comparePrevious, setComparePrevious] = useState(true);
  const [filters, setFilters] = useState({
    from: initialRange.from,
    to: initialRange.to,
    product: '',
    category: '',
    customer: '',
    paymentMethod: '',
    orderStatus: '',
  });
  const [sortCol, setSortCol] = useState('');
  const [sortDir, setSortDir] = useState('desc');

  const granularity = ['daily', 'weekly', 'monthly', 'yearly'].includes(reportType)
    ? reportType
    : 'daily';

  const { data, isLoading } = useGetAdminSalesReportsQuery({
    ...filters,
    granularity,
    comparePrevious: comparePrevious ? 'true' : 'false',
  });
  const { data: catData } = useGetAdminCategoriesQuery();
  const { data: prodData } = useGetAdminProductsQuery({ page: 1, limit: 200 });

  const categories = catData?.data?.categories || [];
  const products = prodData?.data?.products || [];
  const report = data?.data || {};
  const fin = report.financials || {};
  const growth = fin.growth || {};

  const handlePresetChange = (val) => {
    setPreset(val);
    if (val !== 'custom') {
      const range = getPresetDates(val);
      setFilters((prev) => ({ ...prev, from: range.from, to: range.to }));
    }
  };

  const pnlRows = useMemo(
    () => [
      { lineItem: 'Gross Sales (Item Subtotal)', amountPaise: fin.grossSalesPaise || 0, type: 'Revenue' },
      { lineItem: 'Less: Total Discounts', amountPaise: -(fin.totalDiscountsPaise || 0), type: 'Deduction' },
      { lineItem: 'Less: Total Refunds', amountPaise: -(fin.totalRefundsPaise || 0), type: 'Deduction' },
      { lineItem: 'Net Sales (Revenue)', amountPaise: fin.netSalesPaise || 0, type: 'Subtotal' },
      { lineItem: 'Tax & GST Collected (Liability)', amountPaise: fin.taxCollectedPaise || 0, type: 'Tax' },
      { lineItem: 'Shipping Revenue', amountPaise: fin.shippingRevenuePaise || 0, type: 'Shipping' },
      { lineItem: 'Less: Cost of Goods Sold (COGS)', amountPaise: -(fin.cogsPaise || 0), type: 'Cost' },
      { lineItem: 'Gross Profit', amountPaise: fin.grossProfitPaise || 0, type: 'Profit' },
      { lineItem: 'Less: Payment Gateway Charges', amountPaise: -(fin.gatewayChargesPaise || 0), type: 'Expense' },
      { lineItem: 'Less: Shipping Expenses', amountPaise: -(fin.shippingExpensesPaise || 0), type: 'Expense' },
      { lineItem: 'Estimated Net Profit', amountPaise: fin.estimatedNetProfitPaise || 0, type: 'Net Profit' },
      { lineItem: 'Cash Collected (Captured - Refunds)', amountPaise: fin.cashCollectedPaise || 0, type: 'Cashflow' },
    ],
    [fin]
  );

  const reportConfig = useMemo(() => {
    const map = {
      pnl: {
        rows: pnlRows,
        cols: [
          { key: 'lineItem', label: 'Financial Line Item' },
          { key: 'type', label: 'Category' },
          {
            key: 'amountPaise',
            label: 'Amount',
            render: (r) => formatInr(r.amountPaise),
            getValue: (r) => (r.amountPaise / 100).toFixed(2),
          },
        ],
      },
      revenue: {
        rows: report.timeSeries || [],
        cols: [
          { key: 'period', label: 'Date' },
          { key: 'orders', label: 'Orders' },
          { key: 'grossSalesPaise', label: 'Gross Sales', render: (r) => formatInr(r.grossSalesPaise), getValue: (r) => (r.grossSalesPaise / 100).toFixed(2) },
          { key: 'discountsPaise', label: 'Discounts', render: (r) => formatInr(r.discountsPaise), getValue: (r) => (r.discountsPaise / 100).toFixed(2) },
          { key: 'refundsPaise', label: 'Refunds', render: (r) => formatInr(r.refundsPaise), getValue: (r) => (r.refundsPaise / 100).toFixed(2) },
          { key: 'netSalesPaise', label: 'Net Sales', render: (r) => formatInr(r.netSalesPaise), getValue: (r) => (r.netSalesPaise / 100).toFixed(2) },
          { key: 'taxPaise', label: 'Tax (GST)', render: (r) => formatInr(r.taxPaise), getValue: (r) => (r.taxPaise / 100).toFixed(2) },
        ],
      },
      products: {
        rows: report.productSales || [],
        cols: [
          { key: 'productName', label: 'Product' },
          { key: 'sku', label: 'SKU' },
          { key: 'categoryName', label: 'Category' },
          { key: 'unitsSold', label: 'Units' },
          { key: 'grossSalesPaise', label: 'Gross Sales', render: (r) => formatInr(r.grossSalesPaise), getValue: (r) => (r.grossSalesPaise / 100).toFixed(2) },
          { key: 'netSalesPaise', label: 'Net Sales', render: (r) => formatInr(r.netSalesPaise), getValue: (r) => (r.netSalesPaise / 100).toFixed(2) },
          { key: 'cogsPaise', label: 'COGS', render: (r) => formatInr(r.cogsPaise), getValue: (r) => (r.cogsPaise / 100).toFixed(2) },
          { key: 'profitPaise', label: 'Gross Profit', render: (r) => formatInr(r.profitPaise), getValue: (r) => (r.profitPaise / 100).toFixed(2) },
        ],
      },
      categories: {
        rows: report.categorySales || [],
        cols: [
          { key: 'categoryName', label: 'Category' },
          { key: 'unitsSold', label: 'Units Sold' },
          { key: 'grossSalesPaise', label: 'Gross Sales', render: (r) => formatInr(r.grossSalesPaise), getValue: (r) => (r.grossSalesPaise / 100).toFixed(2) },
          { key: 'netSalesPaise', label: 'Net Sales', render: (r) => formatInr(r.netSalesPaise), getValue: (r) => (r.netSalesPaise / 100).toFixed(2) },
          { key: 'profitPaise', label: 'Gross Profit', render: (r) => formatInr(r.profitPaise), getValue: (r) => (r.profitPaise / 100).toFixed(2) },
        ],
      },
      customers: {
        rows: report.customerSales || [],
        cols: [
          { key: 'name', label: 'Customer' },
          { key: 'email', label: 'Email' },
          { key: 'ordersCount', label: 'Orders' },
          { key: 'netSalesPaise', label: 'Net Sales', render: (r) => formatInr(r.netSalesPaise), getValue: (r) => (r.netSalesPaise / 100).toFixed(2) },
          { key: 'aovPaise', label: 'AOV', render: (r) => formatInr(r.aovPaise), getValue: (r) => (r.aovPaise / 100).toFixed(2) },
        ],
      },
      locations: {
        rows: report.locationSales || [],
        cols: [
          { key: 'location', label: 'Location' },
          { key: 'ordersCount', label: 'Orders' },
          { key: 'unitsSold', label: 'Units' },
          { key: 'netSalesPaise', label: 'Net Sales', render: (r) => formatInr(r.netSalesPaise), getValue: (r) => (r.netSalesPaise / 100).toFixed(2) },
          { key: 'shippingPaise', label: 'Shipping', render: (r) => formatInr(r.shippingPaise), getValue: (r) => (r.shippingPaise / 100).toFixed(2) },
        ],
      },
      payments: {
        rows: report.paymentReport || [],
        cols: [
          { key: 'gateway', label: 'Gateway' },
          { key: 'method', label: 'Method' },
          { key: 'transactions', label: 'Transactions' },
          { key: 'capturedPaise', label: 'Captured', render: (r) => formatInr(r.capturedPaise), getValue: (r) => (r.capturedPaise / 100).toFixed(2) },
          { key: 'failedCount', label: 'Failed' },
          { key: 'gatewayFeePaise', label: 'Gateway Fees', render: (r) => formatInr(r.gatewayFeePaise), getValue: (r) => (r.gatewayFeePaise / 100).toFixed(2) },
        ],
      },
      orders: {
        rows: report.orderReport || [],
        cols: [
          { key: 'orderNumber', label: 'Order ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'status', label: 'Status' },
          { key: 'paymentMethod', label: 'Method' },
          { key: 'grossPaise', label: 'Gross', render: (r) => formatInr(r.grossPaise), getValue: (r) => (r.grossPaise / 100).toFixed(2) },
          { key: 'discountPaise', label: 'Discount', render: (r) => formatInr(r.discountPaise), getValue: (r) => (r.discountPaise / 100).toFixed(2) },
          { key: 'taxPaise', label: 'Tax', render: (r) => formatInr(r.taxPaise), getValue: (r) => (r.taxPaise / 100).toFixed(2) },
          { key: 'totalPaise', label: 'Total', render: (r) => formatInr(r.totalPaise), getValue: (r) => (r.totalPaise / 100).toFixed(2) },
        ],
      },
      inventory: {
        rows: report.inventoryReport || [],
        cols: [
          { key: 'productName', label: 'Product' },
          { key: 'sku', label: 'SKU' },
          { key: 'categoryName', label: 'Category' },
          { key: 'stock', label: 'On Hand' },
          { key: 'reservedStock', label: 'Reserved' },
          { key: 'available', label: 'Available' },
          { key: 'valuationPaise', label: 'Valuation', render: (r) => formatInr(r.valuationPaise), getValue: (r) => (r.valuationPaise / 100).toFixed(2) },
        ],
      },
      coupons: {
        rows: report.couponReport || [],
        cols: [
          { key: 'couponCode', label: 'Coupon Code' },
          { key: 'ordersCount', label: 'Orders' },
          { key: 'discountUtilizedPaise', label: 'Discount Utilized', render: (r) => formatInr(r.discountUtilizedPaise), getValue: (r) => (r.discountUtilizedPaise / 100).toFixed(2) },
          { key: 'generatedRevenuePaise', label: 'Generated Revenue', render: (r) => formatInr(r.generatedRevenuePaise), getValue: (r) => (r.generatedRevenuePaise / 100).toFixed(2) },
        ],
      },
      tax: {
        rows: report.taxReport || [],
        cols: [
          { key: 'period', label: 'Period' },
          { key: 'ordersCount', label: 'Orders' },
          { key: 'taxableValuePaise', label: 'Taxable Value', render: (r) => formatInr(r.taxableValuePaise), getValue: (r) => (r.taxableValuePaise / 100).toFixed(2) },
          { key: 'taxCollectedPaise', label: 'GST / Tax Collected', render: (r) => formatInr(r.taxCollectedPaise), getValue: (r) => (r.taxCollectedPaise / 100).toFixed(2) },
        ],
      },
      shipping: {
        rows: report.shippingReport || [],
        cols: [
          { key: 'courierName', label: 'Courier' },
          { key: 'shipmentsCount', label: 'Shipments' },
          { key: 'shippingRevenuePaise', label: 'Shipping Revenue', render: (r) => formatInr(r.shippingRevenuePaise), getValue: (r) => (r.shippingRevenuePaise / 100).toFixed(2) },
          { key: 'shippingExpensePaise', label: 'Shipping Expense', render: (r) => formatInr(r.shippingExpensePaise), getValue: (r) => (r.shippingExpensePaise / 100).toFixed(2) },
          { key: 'deliveredCount', label: 'Delivered' },
          { key: 'rtoCount', label: 'RTO' },
        ],
      },
      cancellations: {
        rows: report.cancellationReport || [],
        cols: [
          { key: 'orderNumber', label: 'Order ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'paymentStatus', label: 'Payment Status' },
          { key: 'cancelledValuePaise', label: 'Cancelled Value', render: (r) => formatInr(r.cancelledValuePaise), getValue: (r) => (r.cancelledValuePaise / 100).toFixed(2) },
          { key: 'reason', label: 'Reason' },
        ],
      },
      returns: {
        rows: report.returnRefundReport || [],
        cols: [
          { key: 'kind', label: 'Type' },
          { key: 'orderNumber', label: 'Order ID' },
          { key: 'customerName', label: 'Customer' },
          { key: 'status', label: 'Status' },
          { key: 'amountPaise', label: 'Refund Amount', render: (r) => formatInr(r.amountPaise), getValue: (r) => (r.amountPaise / 100).toFixed(2) },
          { key: 'reason', label: 'Reason' },
        ],
      },
    };
    return map[reportType] || map.revenue;
  }, [reportType, report, pnlRows]);

  const sortedRows = useMemo(() => {
    const rows = [...(reportConfig.rows || [])];
    if (!sortCol) return rows;
    rows.sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return rows;
  }, [reportConfig.rows, sortCol, sortDir]);

  const toggleSort = (key) => {
    if (sortCol === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortCol(key);
      setSortDir('desc');
    }
  };

  const chartSeries = useMemo(
    () =>
      (report.timeSeries || []).map((t) => ({
        period: t.period,
        'Net Sales (₹)': Math.round((t.netSalesPaise || 0) / 100),
        'Gross Profit (₹)': Math.round((t.grossProfitPaise || 0) / 100),
      })),
    [report.timeSeries]
  );

  const categoryChartData = useMemo(
    () =>
      (report.categorySales || []).slice(0, 8).map((c) => ({
        name: c.categoryName,
        'Net Sales (₹)': Math.round((c.netSalesPaise || 0) / 100),
      })),
    [report.categorySales]
  );

  return (
    <div className="space-y-6">
      <SeoHead title="Sales & Reports — Tummala Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold text-espresso-900">Sales &amp; Financial Reports</h1>
          <p className="mt-1 text-sm text-espresso-700">
            Accurate revenue, tax, COGS, P&amp;L, and operational reports with period comparisons.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToCsv(`tummala-${reportType}-report.csv`, sortedRows, reportConfig.cols)}
            disabled={!sortedRows.length}
          >
            <Download className="h-4 w-4" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportToExcel(`tummala-${reportType}-report.xls`, sortedRows, reportConfig.cols)}
            disabled={!sortedRows.length}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            PDF / Print
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-beige-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <SelectDropdown
          label="Report Type"
          value={reportType}
          onChange={(e) => {
            setReportType(e.target.value);
            setSortCol('');
          }}
          options={REPORT_TYPES}
        />
        <SelectDropdown
          label="Date Range Preset"
          value={preset}
          onChange={(e) => handlePresetChange(e.target.value)}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'yesterday', label: 'Yesterday' },
            { value: '7d', label: 'Last 7 Days' },
            { value: '30d', label: 'Last 30 Days' },
            { value: 'this_month', label: 'This Month' },
            { value: 'last_month', label: 'Last Month' },
            { value: 'this_year', label: 'This Year' },
            { value: 'custom', label: 'Custom Range' },
          ]}
        />
        <Input
          label="From Date"
          type="date"
          value={filters.from}
          onChange={(e) => {
            setPreset('custom');
            setFilters({ ...filters, from: e.target.value });
          }}
        />
        <Input
          label="To Date"
          type="date"
          value={filters.to}
          onChange={(e) => {
            setPreset('custom');
            setFilters({ ...filters, to: e.target.value });
          }}
        />
        <SelectDropdown
          label="Category"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          options={[
            { value: '', label: 'All Categories' },
            ...categories.map((c) => ({ value: c._id, label: c.name })),
          ]}
        />
        <SelectDropdown
          label="Product"
          value={filters.product}
          onChange={(e) => setFilters({ ...filters, product: e.target.value })}
          options={[
            { value: '', label: 'All Products' },
            ...products.map((p) => ({ value: p._id, label: p.name })),
          ]}
        />
        <SelectDropdown
          label="Payment Method"
          value={filters.paymentMethod}
          onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })}
          options={[
            { value: '', label: 'All Payment Methods' },
            { value: 'upi', label: 'UPI' },
            { value: 'credit_card', label: 'Credit Card' },
            { value: 'debit_card', label: 'Debit Card' },
            { value: 'card', label: 'Card' },
            { value: 'netbanking', label: 'Net Banking' },
            { value: 'wallet', label: 'Wallet' },
            { value: 'cod', label: 'COD' },
          ]}
        />
        <Input
          label="Customer Filter"
          value={filters.customer}
          onChange={(e) => setFilters({ ...filters, customer: e.target.value })}
          placeholder="Name, email, or phone"
        />
        <SelectDropdown
          label="Order Status"
          value={filters.orderStatus}
          onChange={(e) => setFilters({ ...filters, orderStatus: e.target.value })}
          options={[
            { value: '', label: 'All Order Statuses' },
            { value: 'pending_payment', label: 'Pending' },
            { value: 'confirmed', label: 'Confirmed' },
            { value: 'processing', label: 'Processing' },
            { value: 'packed', label: 'Packed' },
            { value: 'shipped', label: 'Shipped' },
            { value: 'out_for_delivery', label: 'Out for Delivery' },
            { value: 'delivered', label: 'Delivered' },
            { value: 'cancelled', label: 'Cancelled' },
            { value: 'returned', label: 'Returned' },
            { value: 'refunded', label: 'Refunded' },
          ]}
        />
        <div className="flex items-center justify-between sm:col-span-2 lg:col-span-4">
          <label className="flex items-center gap-2 text-xs text-espresso-800">
            <input
              type="checkbox"
              checked={comparePrevious}
              onChange={(e) => setComparePrevious(e.target.checked)}
              className="h-4 w-4 rounded border-beige-300"
            />
            Compare with previous period
          </label>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const r = getPresetDates('30d');
              setPreset('30d');
              setFilters({
                from: r.from,
                to: r.to,
                product: '',
                category: '',
                customer: '',
                paymentMethod: '',
                orderStatus: '',
              });
            }}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-espresso-600">Gross Sales</span>
            {comparePrevious && <GrowthPill pct={growth.grossSalesPct} />}
          </div>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {formatInr(fin.grossSalesPaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-espresso-600">Net Sales</span>
            {comparePrevious && <GrowthPill pct={growth.netSalesPct} />}
          </div>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {formatInr(fin.netSalesPaise)}
          </p>
          <p className="text-[11px] text-espresso-600">
            Disc: -{formatInr(fin.totalDiscountsPaise)} • Ref: -{formatInr(fin.totalRefundsPaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-espresso-600">Cash Collected</span>
            {comparePrevious && <GrowthPill pct={growth.cashCollectedPct} />}
          </div>
          <p className="mt-1 text-xl font-semibold text-emerald-700">
            {formatInr(fin.cashCollectedPaise)}
          </p>
          <p className="text-[11px] text-espresso-600">
            GST: {formatInr(fin.taxCollectedPaise)} • Ship: {formatInr(fin.shippingRevenuePaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <span className="text-[11px] uppercase tracking-wider text-espresso-600">
            Gross Profit (after COGS)
          </span>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {formatInr(fin.grossProfitPaise)}
          </p>
          <p className="text-[11px] text-espresso-600">COGS: {formatInr(fin.cogsPaise)}</p>
        </div>
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-espresso-600">Est. Net Profit</span>
            {comparePrevious && <GrowthPill pct={growth.netProfitPct} />}
          </div>
          <p className="mt-1 text-xl font-semibold text-espresso-900">
            {formatInr(fin.estimatedNetProfitPaise)}
          </p>
          <p className="text-[11px] text-espresso-600">
            Fees: {formatInr((fin.gatewayChargesPaise || 0) + (fin.shippingExpensesPaise || 0))}
          </p>
        </div>
      </div>

      {/* Interactive Charts */}
      <div className="grid gap-4 lg:grid-cols-2 print:hidden">
        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-espresso-900">
            Net Sales &amp; Gross Profit Trend
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="Net Sales (₹)"
                  stroke="#3E2723"
                  fill="#D7CCC8"
                />
                <Area
                  type="monotone"
                  dataKey="Gross Profit (₹)"
                  stroke="#2E7D32"
                  fill="#C8E6C9"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-beige-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-espresso-900">Category-wise Net Sales</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Net Sales (₹)" fill="#5D4037" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sortable Report Table */}
      <div className="overflow-x-auto rounded-2xl border border-beige-200 bg-white">
        <div className="border-b border-beige-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-espresso-900">
            {REPORT_TYPES.find((r) => r.value === reportType)?.label || 'Report'} ({sortedRows.length}{' '}
            rows)
          </h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-beige-200 bg-beige-50/70 uppercase tracking-wider text-espresso-700">
            <tr>
              {reportConfig.cols.map((col) => (
                <th key={col.key} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex items-center gap-1 font-semibold hover:text-espresso-900"
                  >
                    {col.label}
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-beige-100">
            {isLoading ? (
              <tr>
                <td colSpan={reportConfig.cols.length} className="px-4 py-8 text-center text-espresso-600">
                  Generating report...
                </td>
              </tr>
            ) : sortedRows.length === 0 ? (
              <tr>
                <td colSpan={reportConfig.cols.length} className="px-4 py-8 text-center text-espresso-600">
                  No data matching the selected filters.
                </td>
              </tr>
            ) : (
              sortedRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-beige-50/50">
                  {reportConfig.cols.map((col) => (
                    <td key={col.key} className="px-4 py-2.5 text-espresso-900">
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
