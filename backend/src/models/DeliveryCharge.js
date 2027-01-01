import { createMySqlModel } from './mysqlModel.js';

const DeliveryCharge = createMySqlModel({
  name: 'DeliveryCharge',
  tableName: 'delivery_charges',
  defaults: {
    chargeMode: 'flat',
    chargePaise: 9900,
    baseWeightGrams: 500,
    extraPerKgPaise: 0,
    freeAbovePaise: null,
    estimatedDaysMin: 3,
    estimatedDaysMax: 6,
    isActive: true,
  },
  prepareDoc: (doc) => {
    if (doc.stateName) doc.stateName = String(doc.stateName).trim();
  },
  extractColumns: (doc) => ({
    state_name: doc.stateName || '',
    charge_mode: doc.chargeMode === 'weight' ? 'weight' : 'flat',
    charge_paise: Number(doc.chargePaise ?? 9900),
    base_weight_grams: Number(doc.baseWeightGrams ?? 500),
    extra_per_kg_paise: Number(doc.extraPerKgPaise ?? 0),
    free_above_paise:
      doc.freeAbovePaise === null || doc.freeAbovePaise === undefined || doc.freeAbovePaise === ''
        ? null
        : Number(doc.freeAbovePaise),
    estimated_days_min: Number(doc.estimatedDaysMin ?? 3),
    estimated_days_max: Number(doc.estimatedDaysMax ?? 6),
    is_active: doc.isActive === false ? 0 : 1,
  }),
});

export default DeliveryCharge;
