import mongoose from 'mongoose';
import { SHIPMENT_PROVIDERS, SHIPMENT_STATUSES } from '../constants/enums.js';

const shipmentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    provider: {
      type: String,
      enum: SHIPMENT_PROVIDERS,
      default: 'shiprocket',
    },
    shiprocketOrderId: {
      type: String,
      trim: true,
    },
    shipmentId: {
      type: String,
      trim: true,
    },
    awbCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    courierName: {
      type: String,
      trim: true,
    },
    trackingUrl: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: SHIPMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    weightGrams: {
      type: Number,
      min: 0,
      default: 0,
    },
    dimensionsCm: {
      length: { type: Number, min: 0, default: 0 },
      width: { type: Number, min: 0, default: 0 },
      height: { type: Number, min: 0, default: 0 },
    },
    estimatedDeliveryAt: {
      type: Date,
    },
    deliveredAt: {
      type: Date,
    },
    trackingEvents: [
      {
        status: { type: String, trim: true },
        location: { type: String, trim: true },
        description: { type: String, trim: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Shipment = mongoose.model('Shipment', shipmentSchema);
export default Shipment;
