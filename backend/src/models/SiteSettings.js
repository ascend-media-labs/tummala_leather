import { createMySqlModel } from './mysqlModel.js';
import { DEFAULT_HERO_3D } from '../constants/hero3dDefaults.js';

const SiteSettings = createMySqlModel({
  name: 'SiteSettings',
  tableName: 'site_settings',
  defaults: {
    key: 'default',
    brandName: 'Tummala Group',
    tagline: 'Fine Leather Atelier',
    logo: { url: '', publicId: '', alt: 'Tummala Group' },
    announcementBar: {
      text: 'TIMELESS ARTISTRY IN LEATHER • PAN-INDIA SHIPPING • UPI & CARD PAYMENTS',
      link: '/shop',
      isActive: true,
    },
    aboutUs: {
      heading: 'Crafted in India, Built to Age',
      story:
        'Tummala Group crafts timeless, pastel-inspired full-grain leather bags, wallets, and belts with artisanal attention to detail.',
      imageUrl: '',
    },
    contactInfo: {
      email: '',
      phone: '',
      address: 'Hyderabad, Telangana, India',
      hours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
    },
    socialLinks: {
      instagramUrl: 'https://instagram.com/tummalagroup',
      whatsappNumber: '',
      facebookUrl: '',
      youtubeUrl: '',
    },
    storefrontContent: {},
    instagramShowcase: [],
    footerContent: {
      description:
        'Masterfully handcrafted pastel and classic leather goods designed for modern everyday living across India.',
      copyrightText: 'Tummala Group. All rights reserved.',
    },
    legalPolicies: {
      privacyPolicy:
        '[Placeholder — Review against Indian DPDP Act 2023 before publication] Tummala Group ([Registered Business Name], [Registered Address]) collects only necessary personal data to process orders, shipments, and customer support. Grievance Officer: [Grievance Officer Name], [Grievance Email].',
      termsOfService:
        '[Placeholder — Review against Indian Consumer Protection (E-Commerce) Rules 2020 before publication] Orders placed with [Registered Business Name] are subject to inventory availability, verified payment capture, and Pan-India shipping serviceability.',
      shippingPolicy:
        '[Placeholder — Configure approved dispatch & transit timelines] Pan-India tracked delivery via approved courier partners. Dispatch timelines and shipping fees are calculated at checkout.',
      returnPolicy:
        '[Placeholder — Configure approved return window & conditions] Eligible unused items may be requested for return within the configured return window, subject to quality inspection before refund processing.',
      cancellationPolicy:
        '[Placeholder — Configure approved cancellation rules] Orders may be cancelled prior to shipment dispatch. Once shipped, standard return eligibility applies.',
      cookiePolicy:
        '[Placeholder — Review against Indian DPDP Act 2023 before publication] We use essential cookies for cart/session security and optional analytics cookies only after your explicit consent.',
    },
    legalPolicyVersions: [],
    faqs: [],
    hero3d: DEFAULT_HERO_3D,
    pickupLocation: 'Primary',
    pickupPincode: '500033',
    freeShippingThresholdPaise: 199900,
    defaultShippingFeePaise: 9900,
    shippingConfig: {
      serviceablePincodesMode: 'all',
      allowedPincodes: [],
      blockedPincodes: [],
      defaultEstimatedDaysMin: 3,
      defaultEstimatedDaysMax: 6,
      locationRates: [],
      weightSlabs: [
        { maxGrams: 500, feePaise: 7900 },
        { maxGrams: 1000, feePaise: 11900 },
        { maxGrams: 2500, feePaise: 17900 },
      ],
      codEnabled: true,
      codMinOrderPaise: 0,
      codMaxOrderPaise: 1500000,
      codFeePaise: 0,
      codExcludedPincodes: [],
    },
    taxRateBps: 1800,
    returnWindowDays: 7,
    maintenanceMode: false,
  },
  extractColumns: (doc) => ({
    setting_key: doc.key || 'default',
  }),
});

export default SiteSettings;
