import mongoose from 'mongoose';

const sizeChartSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    unit: {
      type: String,
      enum: ['cm', 'in'],
      default: 'cm',
    },
    columns: {
      type: [String],
      required: true,
      validate: [(arr) => arr.length > 0, 'Size chart must have at least one column'],
    },
    rows: [
      {
        label: { type: String, required: true, trim: true },
        values: [{ type: String, trim: true }],
      },
    ],
    measurementNotes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const SizeChart = mongoose.model('SizeChart', sizeChartSchema);
export default SizeChart;
