import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { Order, Product, Review } from '../models/index.js';

export const createProductReview = asyncHandler(async (req, res) => {
  const { productId, rating, title = '', comment, images = [] } = req.body;
  const numRating = Number(rating);

  if (!productId || !Number.isInteger(numRating) || numRating < 1 || numRating > 5 || !comment) {
    throw new ApiError(400, 'productId, integer rating (1-5), and comment are required');
  }

  const product = await Product.findOne({ _id: productId, status: 'published' });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  // Only verified purchasers with a delivered order can submit a review
  const deliveredOrder = await Order.findOne({
    user: req.user._id,
    status: { $in: ['delivered', 'return_requested', 'returned', 'refunded'] },
    'items.product': product._id,
  }).lean();

  if (!deliveredOrder) {
    throw new ApiError(
      403,
      'Only verified purchasers who have received this product can submit a review'
    );
  }

  const existing = await Review.findOne({ product: product._id, user: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a review for this product');
  }

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    order: deliveredOrder._id,
    rating: numRating,
    title: title.trim(),
    comment: comment.trim(),
    images,
    isVerifiedPurchase: true,
    status: 'pending',
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { review },
        'Review submitted and pending moderation'
      )
    );
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('product', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json(new ApiResponse(200, { reviews }, 'Your reviews fetched'));
});
