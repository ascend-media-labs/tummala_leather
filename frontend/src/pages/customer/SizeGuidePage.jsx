import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Card } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import { useGetSizeChartsQuery } from '../../features/customer/catalogApi.js';

export default function SizeGuidePage() {
  const { data, isLoading } = useGetSizeChartsQuery();
  const charts = data?.data?.sizeCharts || [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <SeoHead
        title="Size Guide — Tummala Group"
        description="Official size charts and measurement guides for Tummala Group leather bags, belts, wallets, and accessories."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
            { '@type': 'ListItem', position: 2, name: 'Size Guide' },
          ],
        }}
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Size Guide' }]} />

      <h1 className="mt-6 text-3xl font-semibold text-espresso-900">Size Guide</h1>
      <p className="mt-2 text-sm text-espresso-700">
        Reference dimensions and fit guidance configured from our catalog size charts.
      </p>

      {isLoading ? (
        <p className="mt-6 text-sm text-espresso-700">Loading size charts...</p>
      ) : charts.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No size charts published yet"
            description="Size charts can be created and managed from the Admin Size Charts console."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {charts.map((chart) => (
            <Card key={chart._id} className="overflow-hidden p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-espresso-900">{chart.name}</h2>
                {chart.unit && (
                  <span className="text-xs font-medium uppercase tracking-wider text-leather-600">
                    Unit: {chart.unit}
                  </span>
                )}
              </div>
              {chart.notes && <p className="mt-1 text-xs text-espresso-700">{chart.notes}</p>}

              {Array.isArray(chart.columns) && chart.columns.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-beige-200 bg-beige-100/60 text-espresso-900">
                        {chart.columns.map((col, idx) => (
                          <th key={idx} className="px-3 py-2 font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(chart.rows || []).map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-beige-200/70">
                          {chart.columns.map((col, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 text-espresso-700">
                              {Array.isArray(row) ? row[cIdx] : row?.[col] || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
