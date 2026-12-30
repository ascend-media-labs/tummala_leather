import { createMySqlModel } from './mysqlModel.js';

const Address = createMySqlModel({
  name: 'Address',
  tableName: 'addresses',
  refs: { user: 'User' },
  defaults: {
    country: 'India',
    label: 'home',
    isDefault: false,
  },
  validateDoc: (doc) => {
    if (!/^[1-9][0-9]{5}$/.test(String(doc.pincode || ''))) {
      throw new Error('Valid 6-digit Indian pincode is required');
    }
    if (!/^[6-9]\d{9}$/.test(String(doc.phone || ''))) {
      throw new Error('Valid 10-digit Indian mobile number is required');
    }
  },
  extractColumns: (doc) => ({
    user_id: String(doc.user),
    full_name: doc.fullName || null,
    phone: doc.phone || null,
    city: doc.city || null,
    state: doc.state || null,
    pincode: doc.pincode || null,
    is_default: doc.isDefault ? 1 : 0,
  }),
});

export default Address;
