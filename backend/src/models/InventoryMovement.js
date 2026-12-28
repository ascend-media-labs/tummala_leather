import mongoose from 'mongoose';
import { INVENTORY_MOVEMENT_TYPES } from '../constants/enums.js';

const inventoryMovementSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: INVENTORY_MOVEMENT_TYPES,
      required: true,
      index: true,
    },
    quantityDelta: {
      type: Number,
      required: true,
      validate: { validator: Number.isInteger, message: 'quantityDelta must be an integer' },
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'previousStock must be an integer' },
    },
    newStock: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'newStock must be an integer' },
    },
    referenceType: {
      type: String,
      trim: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

inventoryMovementSchema.index({ product: 1, variantSku: 1, createdAt: -1 });

const InventoryMovement = mongoose.model('InventoryMovement', inventoryMovementSchema);
export default InventoryMovement;
