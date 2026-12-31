import { sendMail } from '../services/email.service.js';
import { contactEmail } from '../validators/storefront.validator.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isDbReady } from '../config/db.js';
import { DEFAULT_HERO_3D } from '../constants/hero3dDefaults.js';
import {
  Banner,
  Category,
  NewsletterSubscriber,
  Notification,
  Product,
  Review,
  SiteSettings,
} from '../models/index.js';

export const getHomepageData = asyncHandler(async (_req, res) => {
  if (!isDbReady()) {
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          dbConnected: false,
          categories: [],
          featuredProducts: [],
          trendingProducts: [],
          newArrivals: [],
          bestsellers: [],
          banners: { hero: [], collection: [], promo_strip: [] },
          reviews: [],
          settings: null,
        },
        'Storefront data (database not connected)'
      )
    );
  }

  const now = new Date();
  const activeBannerQuery = {
    isActive: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $exists: false } }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $exists: false } }, { endsAt: { $gte: now } }] },
    ],
  };

  const [
    categories,
    featuredProducts,
    trendingProducts,
    newArrivals,
    bestsellers,
    activeBanners,
    reviews,
    settings,
  ] = await Promise.all([
    Category.find({ isActive: true, parentCategory: null })
      .sort({ sortOrder: 1, name: 1 })
      .limit(12)
      .lean(),
    Product.find({ status: 'published', isFeatured: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Product.find({ status: 'published', isTrending: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Product.find({ status: 'published' })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({ status: 'published', isBestseller: true })
      .populate('category', 'name slug')
      .sort({ ratingsAverage: -1, createdAt: -1 })
      .limit(6)
      .lean(),
    Banner.find(activeBannerQuery).sort({ sortOrder: 1, createdAt: -1 }).lean(),
    Review.find({ status: 'approved' })
      .populate('user', 'name')
      .populate('product', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    SiteSettings.findOne({ key: 'default' }).lean(),
  ]);

  const banners = {
    hero: activeBanners.filter((b) => b.placement === 'hero'),
    collection: activeBanners.filter((b) => b.placement === 'collection'),
    promo_strip: activeBanners.filter((b) => b.placement === 'promo_strip'),
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        dbConnected: true,
        categories,
        featuredProducts,
        trendingProducts,
        newArrivals,
        bestsellers,
        banners,
        reviews,
        settings: settings
          ? { ...settings, hero3d: settings.hero3d?.items?.length ? settings.hero3d : DEFAULT_HERO_3D }
          : { hero3d: DEFAULT_HERO_3D },
      },
      'Homepage data fetched successfully'
    )
  );
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected. Configure MONGODB_URI to subscribe.');
  }

  const { email, source = 'homepage' } = req.body;

  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { email, source, isSubscribed: true },
    { upsert: true, new: true, runValidators: true }
  );

  return res.status(201).json(
    new ApiResponse(
      201,
      { email: subscriber.email, isSubscribed: subscriber.isSubscribed },
      'Subscribed to Tummala Atelier updates'
    )
  );
});

export const getPublicCmsContent = asyncHandler(async (_req, res) => {
  const settings = isDbReady() ? await SiteSettings.findOne({ key: 'default' }).lean() : null;
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        brandName: settings?.brandName || 'Tummala Group',
        storefrontContent: settings?.storefrontContent || {},
        logo: settings?.logo || null,
        announcementBar: settings?.announcementBar || null,
        aboutUs: settings?.aboutUs || null,
        contactInfo: settings?.contactInfo || null,
        socialLinks: settings?.socialLinks || null,
        footerContent: settings?.footerContent || null,
        legalPolicies: settings?.legalPolicies || null,
        legalPolicyVersions: settings?.legalPolicyVersions || [],
        faqs: settings?.faqs || [],
        seoDefaults: settings?.seoDefaults || null,
        hero3d: settings?.hero3d?.items?.length ? settings.hero3d : DEFAULT_HERO_3D,
      },
      'CMS content fetched'
    )
  );
});

export const sendContactMessage = asyncHandler(async (req, res) => {
  if (!isDbReady()) throw new ApiError(503, 'Contact service unavailable.');
  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const recipient = contactEmail.safeParse(
    settings?.contactInfo?.email || 'support@tummalagroup.com'
  );
  if (!recipient.success) throw new ApiError(503, 'Contact service unavailable.');
  const { name, email, phone, subject, message } = req.body;

  // Always persist contact enquiry in admin notifications so messages are never lost if SMTP is unconfigured
  await Notification.create({
    audience: 'admin',
    type: 'CONTACT_ENQUIRY',
    title: `Contact Enquiry: ${subject}`,
    message: `${name} (${email}${phone ? `, ${phone}` : ''}): ${message}`,
    link: '/admin/notifications',
    metadata: { name, email, phone: phone || '', subject },
  }).catch(() => {});

  const result = await sendMail({
    to: recipient.data,
    replyTo: email,
    subject: 'Website enquiry - ' + subject,
    text: [
      'Name: ' + name,
      'Email: ' + email,
      'Phone: ' + (phone || 'Not provided'),
      '',
      message,
    ].join('\n'),
  }).catch(() => null);
  if (!result?.delivered) throw new ApiError(503, 'Message could not be sent.');

  return res.status(200).json(new ApiResponse(200, {}, 'Message sent.'));
});
