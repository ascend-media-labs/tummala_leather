import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    image: {
      url: { type: String, required: true, trim: true },
      publicId: { type: String, trim: true },
      mobileUrl: { type: String, trim: true },
    },
    ctaLabel: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    ctaLink: {
      type: String,
      trim: true,
    },
    placement: {
      type: String,
      enum: ['hero', 'collection', 'promo_strip'],
      default: 'hero',
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    startsAt: {
      type: Date,
    },
    endsAt: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

const Banner = mongoose.model('Banner', bannerSchema);
export default Banner;
