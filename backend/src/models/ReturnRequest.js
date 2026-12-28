import mongoose from 'mongoose';
import { RETURN_STATUSES, RETURN_TYPES } from '../constants/enums.js';

const returnRequestSchema = new mongoose.Schema(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: RETURN_TYPES,
      default: 'return',
    },
    items: [
      {
        variantSku: { type: String, required: true, trim: true, uppercase: true },
        quantity: {
          type: Number,
          required: true,
          min: 1,
          validate: { validator: Number.isInteger, message: 'Quantity must be an integer' },
        },
        unitPricePaise: {
          type: Number,
          required: true,
          min: 0,
          validate: { validator: Number.isInteger, message: 'unitPricePaise must be an integer' },
        },
        reason: { type: String, trim: true },
      },
    ],
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    evidenceImages: [
      {
        url: { type: String, trim: true },
        publicId: { type: String, trim: true },
      },
    ],
    status: {
      type: String,
      enum: RETURN_STATUSES,
      default: 'requested',
      index: true,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

const ReturnRequest = mongoose.model('ReturnRequest', returnRequestSchema);
export default ReturnRequest;
