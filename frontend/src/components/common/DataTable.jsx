import { EmptyState } from '../FeedbackStates.jsx';
import { TableSkeleton } from './Skeleton.jsx';

export default function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display right now.',
  keyExtractor = (row, idx) => row.id || row._id || idx,
}) {
  if (isLoading) {
    return <TableSkeleton rows={5} cols={columns.length || 4} />;
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-beige-200/90 bg-ivory-50 shadow-soft">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="border-b border-beige-200 bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-espresso-700">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={`px-5 py-3.5 ${col.headerClassName || ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-beige-200/60">
          {data.map((row, idx) => (
            <tr
              key={keyExtractor(row, idx)}
              className="transition-colors hover:bg-[#FAF7F2]"
            >
              {columns.map((col) => (
                <td key={col.key} className={`px-5 py-3.5 text-espresso-900 ${col.cellClassName || ''}`}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
