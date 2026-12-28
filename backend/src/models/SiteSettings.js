import mongoose from 'mongoose';

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      trim: true,
    },
    brandName: {
      type: String,
      default: 'Tummala Group',
      trim: true,
    },
    tagline: {
      type: String,
      default: 'Fine Leather Atelier',
      trim: true,
    },
    logo: {
      url: { type: String, trim: true, default: '' },
      publicId: { type: String, trim: true, default: '' },
      alt: { type: String, trim: true, default: 'Tummala Group' },
    },
    announcementBar: {
      text: {
        type: String,
        trim: true,
        default: 'TIMELESS ARTISTRY IN LEATHER • PAN-INDIA SHIPPING • UPI & CARD PAYMENTS',
      },
      link: { type: String, trim: true, default: '/shop' },
      isActive: { type: Boolean, default: true },
    },
    aboutUs: {
      heading: { type: String, trim: true, default: 'Crafted in India, Built to Age' },
      story: {
        type: String,
        trim: true,
        default:
          'Tummala Group crafts timeless, pastel-inspired full-grain leather bags, wallets, and belts with artisanal attention to detail.',
      },
      imageUrl: { type: String, trim: true, default: '' },
    },
    contactInfo: {
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: 'Hyderabad, Telangana, India' },
      hours: { type: String, trim: true, default: 'Mon–Sat, 10:00 AM – 7:00 PM IST' },
    },
    socialLinks: {
      instagramUrl: { type: String, trim: true, default: 'https://instagram.com/tummalagroup' },
      whatsappNumber: { type: String, trim: true, default: '' },
      facebookUrl: { type: String, trim: true, default: '' },
      youtubeUrl: { type: String, trim: true, default: '' },
    },
    instagramShowcase: [
      {
        imageUrl: { type: String, trim: true },
        caption: { type: String, trim: true },
        postUrl: { type: String, trim: true },
      },
    ],
    footerContent: {
      description: {
        type: String,
        trim: true,
        default:
          'Masterfully handcrafted pastel and classic leather goods designed for modern everyday living across India.',
      },
      copyrightText: {
        type: String,
        trim: true,
        default: 'Tummala Group. All rights reserved.',
      },
    },
    legalPolicies: {
      privacyPolicy: {
        type: String,
        trim: true,
        default:
          '[Placeholder — Review against Indian DPDP Act 2023 before publication] Tummala Group ([Registered Business Name], [Registered Address]) collects only necessary personal data to process orders, shipments, and customer support. Grievance Officer: [Grievance Officer Name], [Grievance Email].',
      },
      termsOfService: {
        type: String,
        trim: true,
        default:
          '[Placeholder — Review against Indian Consumer Protection (E-Commerce) Rules 2020 before publication] Orders placed with [Registered Business Name] are subject to inventory availability, verified payment capture, and Pan-India shipping serviceability.',
      },
      shippingPolicy: {
        type: String,
        trim: true,
        default:
          '[Placeholder — Configure approved dispatch & transit timelines] Pan-India tracked delivery via approved courier partners. Dispatch timelines and shipping fees are calculated at checkout.',
      },
      returnPolicy: {
        type: String,
        trim: true,
        default:
          '[Placeholder — Configure approved return window & conditions] Eligible unused items may be requested for return within the configured return window, subject to quality inspection before refund processing.',
      },
      cancellationPolicy: {
        type: String,
        trim: true,
        default:
          '[Placeholder — Configure approved cancellation rules] Orders may be cancelled prior to shipment dispatch. Once shipped, standard return eligibility applies.',
      },
      cookiePolicy: {
        type: String,
        trim: true,
        default:
          '[Placeholder — Review against Indian DPDP Act 2023 before publication] We use essential cookies for cart/session security and optional analytics cookies only after your explicit consent.',
      },
    },
    legalPolicyVersions: [
      {
        policyKey: { type: String, trim: true, required: true },
        version: { type: Number, required: true },
        content: { type: String, trim: true },
        note: { type: String, trim: true },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    faqs: [
      {
        question: { type: String, trim: true, required: true },
        answer: { type: String, trim: true, required: true },
        category: { type: String, trim: true, default: 'General' },
      },
    ],
    supportEmail: { type: String, trim: true },
    supportPhone: { type: String, trim: true },
    whatsappNumber: { type: String, trim: true },
    instagramHandle: { type: String, trim: true },
    gstNumber: { type: String, trim: true },
    pickupLocation: { type: String, default: 'Primary', trim: true },
    pickupPincode: { type: String, default: '500033', trim: true },
    freeShippingThresholdPaise: {
      type: Number,
      min: 0,
      default: 199900,
      validate: {
        validator: Number.isInteger,
        message: 'freeShippingThresholdPaise must be an integer in paise',
      },
    },
    defaultShippingFeePaise: {
      type: Number,
      min: 0,
      default: 9900,
      validate: {
        validator: Number.isInteger,
        message: 'defaultShippingFeePaise must be an integer in paise',
      },
    },
    taxRateBps: {
      type: Number,
      min: 0,
      default: 1800,
      validate: { validator: Number.isInteger, message: 'taxRateBps must be an integer' },
    },
    returnWindowDays: {
      type: Number,
      min: 0,
      default: 7,
      validate: { validator: Number.isInteger, message: 'returnWindowDays must be an integer' },
    },
    maintenanceMode: { type: Boolean, default: false },
    seoDefaults: {
      metaTitle: { type: String, trim: true },
      metaDescription: { type: String, trim: true },
      ogImage: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
export default SiteSettings;
