import mongoose from 'mongoose';
import { COUPON_DISCOUNT_TYPES } from '../constants/enums.js';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    discountType: {
      type: String,
      enum: COUPON_DISCOUNT_TYPES,
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'discountValue must be an integer (percentage 1-100 or paise)',
      },
    },
    maxDiscountPaise: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: (v) => v === null || Number.isInteger(v),
        message: 'maxDiscountPaise must be an integer in paise',
      },
    },
    minOrderPaise: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'minOrderPaise must be an integer in paise',
      },
    },
    usageLimit: {
      type: Number,
      min: 1,
      default: null,
    },
    usedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    perUserLimit: {
      type: Number,
      min: 1,
      default: 1,
    },
    validFrom: {
      type: Date,
      required: true,
    },
    validUntil: {
      type: Date,
      required: true,
    },
    applicableCategories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    applicableProducts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

couponSchema.pre('validate', function validateCoupon(next) {
  if (this.discountType === 'percentage' && this.discountValue > 100) {
    return next(new Error('Percentage discount cannot exceed 100'));
  }
  if (this.validUntil <= this.validFrom) {
    return next(new Error('validUntil must be after validFrom'));
  }
  return next();
});

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
