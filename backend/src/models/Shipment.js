import { createMySqlModel } from './mysqlModel.js';

const Shipment = createMySqlModel({
  name: 'Shipment',
  tableName: 'shipments',
  refs: { order: 'Order' },
  defaults: {
    provider: 'shiprocket',
    status: 'pending',
    trackingEvents: [],
  },
  extractColumns: (doc) => ({
    order_id: String(doc.order?._id || doc.order),
    awb_code: doc.awbCode || null,
    courier_name: doc.courierName || null,
    tracking_url: doc.trackingUrl || null,
    status: doc.status || 'pending',
  }),
});

export default Shipment;
