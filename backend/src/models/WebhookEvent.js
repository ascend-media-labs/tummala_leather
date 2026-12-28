import mongoose from 'mongoose';
import { WEBHOOK_PROVIDERS, WEBHOOK_STATUSES } from '../constants/enums.js';

const webhookEventSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: WEBHOOK_PROVIDERS,
      required: true,
      index: true,
    },
    eventId: {
      type: String,
      required: true,
      trim: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    signature: {
      type: String,
      trim: true,
    },
    verified: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: WEBHOOK_STATUSES,
      default: 'received',
      index: true,
    },
    errorMessage: {
      type: String,
      trim: true,
    },
    processedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
export default WebhookEvent;
