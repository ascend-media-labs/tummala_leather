import mongoose from 'mongoose';
import { STOCK_RESERVATION_STATUSES } from '../constants/enums.js';

const stockReservationSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    variantSku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Quantity must be an integer' },
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: STOCK_RESERVATION_STATUSES,
      default: 'active',
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

const StockReservation = mongoose.model('StockReservation', stockReservationSchema);
export default StockReservation;
