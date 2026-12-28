import mongoose from 'mongoose';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  SALES_CHANNELS,
  SHIPMENT_STATUSES,
} from '../constants/enums.js';

const paiseInt = (label, required = true) => ({
  type: Number,
  required,
  min: [0, `${label} cannot be negative`],
  validate: {
    validator: Number.isInteger,
    message: `${label} must be an integer in paise`,
  },
});

const orderItemSnapshotSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: { type: String, required: true, trim: true },
    productSlug: { type: String, required: true, trim: true },
    variantSku: { type: String, required: true, trim: true, uppercase: true },
    color: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    imageUrl: { type: String, trim: true },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Quantity must be an integer' },
    },
    regularPricePaise: paiseInt('Regular price'),
    unitPricePaise: paiseInt('Unit price'),
    taxRateBps: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: 'taxRateBps must be an integer' },
    },
    taxAmountPaise: paiseInt('Tax amount'),
    lineTotalPaise: paiseInt('Line total'),
  },
  { _id: false }
);

const addressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    landmark: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, 'Invalid 6-digit Indian pincode'],
    },
    country: { type: String, default: 'India', trim: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: SALES_CHANNELS,
      default: 'website',
      index: true,
    },
    channelMetadata: {
      handle: { type: String, trim: true },
      referenceId: { type: String, trim: true },
    },
    items: {
      type: [orderItemSnapshotSchema],
      validate: [(arr) => arr.length > 0, 'Order must contain at least one item'],
    },
    shippingAddress: {
      type: addressSnapshotSchema,
      required: true,
    },
    pricing: {
      subtotalPaise: paiseInt('Subtotal'),
      discountPaise: paiseInt('Discount'),
      couponCode: { type: String, trim: true, uppercase: true, default: null },
      shippingFeePaise: paiseInt('Shipping fee'),
      taxTotalPaise: paiseInt('Tax total'),
      grandTotalPaise: paiseInt('Grand total'),
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending_payment',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'created',
      index: true,
    },
    shipmentStatus: {
      type: String,
      enum: SHIPMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    refundStatus: {
      type: String,
      enum: ['none', 'pending', 'partial', 'refunded'],
      default: 'none',
      index: true,
    },
    timeline: [
      {
        status: { type: String, required: true },
        note: { type: String, trim: true },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1, status: 1 });
orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

const Order = mongoose.model('Order', orderSchema);
export default Order;
