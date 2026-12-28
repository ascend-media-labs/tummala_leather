import mongoose from 'mongoose';
import { REFUND_STATUSES } from '../constants/enums.js';

const refundSchema = new mongoose.Schema(
  {
    returnRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReturnRequest',
      default: null,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'amountPaise must be an integer' },
    },
    method: {
      type: String,
      enum: ['razorpay', 'manual_upi', 'bank_transfer'],
      default: 'razorpay',
    },
    razorpayRefundId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    status: {
      type: String,
      enum: REFUND_STATUSES,
      default: 'pending',
      index: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    processedAt: {
      type: Date,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

const Refund = mongoose.model('Refund', refundSchema);
export default Refund;
