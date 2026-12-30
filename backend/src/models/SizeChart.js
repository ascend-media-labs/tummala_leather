import { createMySqlModel } from './mysqlModel.js';

const SizeChart = createMySqlModel({
  name: 'SizeChart',
  tableName: 'size_charts',
  defaults: {
    unit: 'cm',
    columns: [],
    rows: [],
    isActive: true,
  },
  extractColumns: (doc) => ({
    name: doc.name,
    unit: doc.unit || 'cm',
    columns_list: Array.isArray(doc.columns) ? doc.columns.join(', ') : null,
    is_active: doc.isActive === false ? 0 : 1,
  }),
});

export default SizeChart;
