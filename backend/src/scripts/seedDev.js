/**
 * DEVELOPMENT-ONLY SEED SCRIPT
 * Populates sample categories, size charts, and leather products (all clearly labeled as sample data).
 * Never runs in production.
 */
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Category, Product, SiteSettings, SizeChart } from '../models/index.js';

async function seedDevelopmentData() {
  if (env.nodeEnv === 'production') {
    console.error('[SEED] Refusing to run development seed script in production.');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[SEED] Cannot seed without a valid MONGODB_URI in backend/.env');
    process.exit(1);
  }

  try {
    await SiteSettings.findOneAndUpdate(
      { key: 'default' },
      {
        key: 'default',
        brandName: 'Tummala Group',
        tagline: 'Fine Leather Atelier',
        freeShippingThresholdPaise: 199900,
        defaultShippingFeePaise: 9900,
        taxRateBps: 1800,
        returnWindowDays: 7,
      },
      { upsert: true, new: true }
    );

    const bagsCat = await Category.findOneAndUpdate(
      { slug: 'leather-bags' },
      {
        name: 'Leather Bags',
        slug: 'leather-bags',
        description: '[DEV SAMPLE] Handcrafted leather totes, crossbodies, and satchels.',
        image: { url: '/images/hero/handbag.jpg', alt: 'Leather Bags' },
        sortOrder: 1,
        isActive: true,
      },
      { upsert: true, new: true }
    );

    const walletsCat = await Category.findOneAndUpdate(
      { slug: 'leather-wallets' },
      {
        name: 'Leather Wallets',
        slug: 'leather-wallets',
        description: '[DEV SAMPLE] Slim cardholders and bifold wallets in pastel & classic leather.',
        image: { url: '/images/hero/wallet.jpg', alt: 'Leather Wallets' },
        sortOrder: 2,
        isActive: true,
      },
      { upsert: true, new: true }
    );

    const beltsCat = await Category.findOneAndUpdate(
      { slug: 'leather-belts' },
      {
        name: 'Leather Belts',
        slug: 'leather-belts',
        description: '[DEV SAMPLE] Full-grain leather belts with brushed brass buckles.',
        image: { url: '/images/hero/belt.jpg', alt: 'Leather Belts' },
        sortOrder: 3,
        isActive: true,
      },
      { upsert: true, new: true }
    );

    const bagChart = await SizeChart.findOneAndUpdate(
      { name: 'Standard Tote & Crossbody Chart' },
      {
        name: 'Standard Tote & Crossbody Chart',
        category: bagsCat._id,
        unit: 'cm',
        columns: ['Size', 'Width', 'Height', 'Depth', 'Strap Drop'],
        rows: [
          { label: 'Mini', values: ['22', '16', '8', '55'] },
          { label: 'Medium', values: ['30', '24', '12', '28'] },
          { label: 'Large Tote', values: ['38', '30', '14', '26'] },
        ],
        measurementNotes: '[DEV SAMPLE] Measurements may vary by ±0.5 cm due to handcrafting.',
      },
      { upsert: true, new: true }
    );

    const sampleProducts = [
      {
        name: '[DEV SAMPLE] Ivory Blossom Leather Tote',
        slug: 'dev-sample-ivory-blossom-leather-tote',
        category: bagsCat._id,
        images: [{ url: '/images/hero/handbag.jpg', alt: 'Ivory Blossom Leather Tote', isPrimary: true }],
        description:
          '[DEV SAMPLE] Supple full-grain pastel leather tote with cotton-twill lining and brass hardware.',
        shortDescription: '[DEV SAMPLE] Handcrafted pastel ivory leather tote.',
        leatherMaterial: 'Full-Grain Vegetable-Tanned Cowhide',
        careInstructions: 'Wipe with a soft dry cloth. Keep away from direct moisture.',
        sizeChart: bagChart._id,
        weightGrams: 680,
        dimensionsCm: { length: 38, width: 14, height: 30 },
        isFeatured: true,
        isBestseller: true,
        status: 'published',
        salesChannels: ['website', 'instagram', 'whatsapp'],
        variants: [
          {
            sku: 'TG-BAG-IVR-LG',
            color: 'Warm Ivory',
            colorHex: '#FAF7F2',
            size: 'Large',
            finish: 'Matte Pebble',
            regularPricePaise: 599900,
            sellingPricePaise: 499900,
            stock: 18,
            reservedStock: 0,
            weightGrams: 680,
          },
          {
            sku: 'TG-BAG-TAN-LG',
            color: 'Saddle Tan',
            colorHex: '#A66E44',
            size: 'Large',
            finish: 'Smooth Saddle',
            regularPricePaise: 599900,
            sellingPricePaise: 499900,
            stock: 12,
            reservedStock: 0,
            weightGrams: 680,
          },
        ],
        seo: {
          metaTitle: '[DEV SAMPLE] Ivory Blossom Leather Tote | Tummala Group',
          metaDescription: '[DEV SAMPLE] Shop handcrafted pastel ivory leather tote.',
        },
      },
      {
        name: '[DEV SAMPLE] Blush Beige Bifold Wallet',
        slug: 'dev-sample-blush-beige-bifold-wallet',
        category: walletsCat._id,
        images: [{ url: '/images/hero/wallet.jpg', alt: 'Blush Beige Bifold Wallet', isPrimary: true }],
        description:
          '[DEV SAMPLE] Compact 6-slot leather bifold wallet with RFID-shielded lining.',
        shortDescription: '[DEV SAMPLE] Minimalist pastel leather wallet.',
        leatherMaterial: 'Nappa Calfskin Leather',
        careInstructions: 'Condition every 6 months with neutral leather balm.',
        weightGrams: 110,
        dimensionsCm: { length: 11, width: 9, height: 2 },
        isFeatured: true,
        status: 'published',
        salesChannels: ['website', 'whatsapp'],
        variants: [
          {
            sku: 'TG-WAL-BGE-OS',
            color: 'Pastel Beige',
            colorHex: '#EBDCCB',
            size: 'One Size',
            finish: 'Soft Nappa',
            regularPricePaise: 199900,
            sellingPricePaise: 149900,
            stock: 35,
            reservedStock: 0,
            weightGrams: 110,
          },
        ],
      },
      {
        name: '[DEV SAMPLE] Cognac Heritage Dress Belt',
        slug: 'dev-sample-cognac-heritage-dress-belt',
        category: beltsCat._id,
        images: [{ url: '/images/hero/belt.jpg', alt: 'Cognac Heritage Dress Belt', isPrimary: true }],
        description: '[DEV SAMPLE] Single-piece full-grain leather belt with solid brass buckle.',
        shortDescription: '[DEV SAMPLE] Classic warm leather belt.',
        leatherMaterial: 'Full-Grain Bridle Leather',
        careInstructions: 'Hang vertically after use.',
        weightGrams: 240,
        isBestseller: true,
        status: 'published',
        salesChannels: ['website', 'instagram'],
        variants: [
          {
            sku: 'TG-BLT-COG-32',
            color: 'Cognac Brown',
            colorHex: '#7C4D2B',
            size: '32',
            finish: 'Burnished',
            regularPricePaise: 249900,
            sellingPricePaise: 199900,
            stock: 20,
            reservedStock: 0,
            weightGrams: 240,
          },
          {
            sku: 'TG-BLT-COG-34',
            color: 'Cognac Brown',
            colorHex: '#7C4D2B',
            size: '34',
            finish: 'Burnished',
            regularPricePaise: 249900,
            sellingPricePaise: 199900,
            stock: 15,
            reservedStock: 0,
            weightGrams: 240,
          },
        ],
      },
    ];

    for (const product of sampleProducts) {
      await Product.findOneAndUpdate({ slug: product.slug }, product, {
        upsert: true,
        new: true,
        runValidators: true,
      });
    }

    console.log('[SEED] Development sample data seeded successfully (3 categories, 1 size chart, 3 products).');
  } finally {
    await disconnectDB();
  }
}

seedDevelopmentData().catch((err) => {
  console.error('[SEED] Failed:', err.message);
  process.exit(1);
});
