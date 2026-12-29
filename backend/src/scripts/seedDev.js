/**
 * DEVELOPMENT-ONLY SEED SCRIPT
 * Populates sample categories, size charts, and leather products (all clearly labeled as sample data).
 * Never runs in production.
 */
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Category, Product, SiteSettings, SizeChart } from '../models/index.js';

const CATEGORY_DEFS = [
  {
    name: 'Leather Handbags',
    slug: 'leather-bags',
    description: '[DEV SAMPLE] Handcrafted leather totes, crossbodies, and satchels.',
    image: { url: '/images/hero/handbag.jpg', alt: 'Leather Handbags' },
    sortOrder: 1,
  },
  {
    name: 'Leather Wallets',
    slug: 'leather-wallets',
    description: '[DEV SAMPLE] Slim cardholders and bifold wallets in pastel & classic leather.',
    image: { url: '/images/hero/wallet.jpg', alt: 'Leather Wallets' },
    sortOrder: 2,
  },
  {
    name: 'Leather Belts',
    slug: 'leather-belts',
    description: '[DEV SAMPLE] Full-grain leather belts with brushed brass buckles.',
    image: { url: '/images/hero/belt.jpg', alt: 'Leather Belts' },
    sortOrder: 3,
  },
  {
    name: 'Leather Backpacks',
    slug: 'leather-backpacks',
    description: '[DEV SAMPLE] Structured full-grain rucksacks built for city & studio days.',
    image: { url: '/images/hero/backpack.jpg', alt: 'Leather Backpacks' },
    sortOrder: 4,
  },
  {
    name: 'Laptop Bags',
    slug: 'laptop-bags',
    description: '[DEV SAMPLE] Tailored leather briefcases and padded 16" laptop sleeves.',
    image: { url: '/images/hero/laptop-bag.jpg', alt: 'Laptop Bags' },
    sortOrder: 5,
  },
  {
    name: 'Travel Bags',
    slug: 'travel-bags',
    description: '[DEV SAMPLE] Spacious cabin weekender duffels with reinforced brass hardware.',
    image: { url: '/images/hero/travel-bag.jpg', alt: 'Travel Bags' },
    sortOrder: 6,
  },
  {
    name: 'Leather Footwear',
    slug: 'leather-footwear',
    description: '[DEV SAMPLE] Hand-lasted leather penny loafers and everyday mules.',
    image: { url: '/images/hero/footwear.jpg', alt: 'Leather Footwear' },
    sortOrder: 7,
  },
  {
    name: 'Leather Jackets',
    slug: 'leather-jackets',
    description: '[DEV SAMPLE] Supple lambskin and full-grain tailored outerwear.',
    image: { url: '/images/hero/jacket.jpg', alt: 'Leather Jackets' },
    sortOrder: 8,
  },
  {
    name: 'Crossbody & Sling Bags',
    slug: 'crossbody-bags',
    description: '[DEV SAMPLE] Compact hands-free leather slings and shoulder silhouettes.',
    image: { url: '/images/hero/handbag-open.jpg', alt: 'Crossbody & Sling Bags' },
    sortOrder: 9,
  },
  {
    name: 'Desk & Travel Accessories',
    slug: 'leather-accessories',
    description: '[DEV SAMPLE] Passport folios, valet trays, and leather key organizers.',
    image: { url: '/images/hero/wallet-open.jpg', alt: 'Desk & Travel Accessories' },
    sortOrder: 10,
  },
];

function makeProduct({
  name,
  slug,
  categoryId,
  image,
  price,
  mrp,
  color = 'Cognac Brown',
  colorHex = '#8C5F44',
  size = 'One Size',
  material = 'Full-Grain Vegetable-Tanned Cowhide',
  sku,
  featured = false,
  bestseller = false,
  sizeChart = undefined,
}) {
  return {
    name: `[DEV SAMPLE] ${name}`,
    slug,
    category: categoryId,
    images: [{ url: image, alt: name, isPrimary: true }],
    description: `[DEV SAMPLE] Handcrafted ${name.toLowerCase()} in ${material.toLowerCase()} with solid antique brass hardware.`,
    shortDescription: `[DEV SAMPLE] ${name} crafted in fine Indian leather.`,
    leatherMaterial: material,
    careInstructions: 'Wipe with a soft dry cloth. Store in the included cotton dust bag.',
    ...(sizeChart ? { sizeChart } : {}),
    weightGrams: 420,
    isFeatured: featured,
    isBestseller: bestseller,
    status: 'published',
    salesChannels: ['website', 'instagram', 'whatsapp'],
    variants: [
      {
        sku,
        color,
        colorHex,
        size,
        finish: 'Matte Pebble',
        regularPricePaise: mrp,
        sellingPricePaise: price,
        stock: 20,
        reservedStock: 0,
        weightGrams: 420,
      },
      {
        sku: `${sku}-ESP`,
        color: 'Dark Espresso',
        colorHex: '#3E2A22',
        size,
        finish: 'Smooth Grain',
        regularPricePaise: mrp,
        sellingPricePaise: price,
        stock: 14,
        reservedStock: 0,
        weightGrams: 420,
      },
    ],
    seo: {
      metaTitle: `[DEV SAMPLE] ${name} | Tummala Group`,
      metaDescription: `[DEV SAMPLE] Shop ${name} from Tummala Group.`,
    },
  };
}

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

    const catMap = {};
    for (const def of CATEGORY_DEFS) {
      const cat = await Category.findOneAndUpdate(
        { slug: def.slug },
        { ...def, isActive: true },
        { upsert: true, new: true }
      );
      catMap[def.slug] = cat;
    }

    const bagChart = await SizeChart.findOneAndUpdate(
      { name: 'Standard Tote & Crossbody Chart' },
      {
        name: 'Standard Tote & Crossbody Chart',
        category: catMap['leather-bags']._id,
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
      // 1. Leather Handbags (3)
      makeProduct({
        name: 'Ivory Blossom Leather Tote',
        slug: 'dev-sample-ivory-blossom-leather-tote',
        categoryId: catMap['leather-bags']._id,
        image: '/images/hero/handbag.jpg',
        price: 499900,
        mrp: 599900,
        color: 'Cognac Tan',
        colorHex: '#A8795C',
        size: 'Large',
        sku: 'TG-BAG-IVR-LG',
        featured: true,
        bestseller: true,
        sizeChart: bagChart._id,
      }),
      makeProduct({
        name: 'Atelier Structured Satchel',
        slug: 'dev-sample-atelier-structured-satchel',
        categoryId: catMap['leather-bags']._id,
        image: '/images/hero/handbag-open.jpg',
        price: 549900,
        mrp: 649900,
        color: 'Warm Camel',
        colorHex: '#BA8F74',
        size: 'Medium',
        sku: 'TG-BAG-SAT-MD',
        featured: true,
      }),
      makeProduct({
        name: 'Pastel Rose Top-Handle Bag',
        slug: 'dev-sample-pastel-rose-top-handle-bag',
        categoryId: catMap['leather-bags']._id,
        image: '/images/hero/handbag.jpg',
        price: 449900,
        mrp: 529900,
        color: 'Blush Beige',
        colorHex: '#D6B5A5',
        size: 'Medium',
        sku: 'TG-BAG-ROS-MD',
      }),

      // 2. Leather Wallets (3)
      makeProduct({
        name: 'Blush Beige Bifold Wallet',
        slug: 'dev-sample-blush-beige-bifold-wallet',
        categoryId: catMap['leather-wallets']._id,
        image: '/images/hero/wallet.jpg',
        price: 149900,
        mrp: 199900,
        color: 'Espresso',
        colorHex: '#654536',
        material: 'Nappa Calfskin Leather',
        sku: 'TG-WAL-BGE-OS',
        featured: true,
      }),
      makeProduct({
        name: 'Heritage RFID Cardholder',
        slug: 'dev-sample-heritage-rfid-cardholder',
        categoryId: catMap['leather-wallets']._id,
        image: '/images/hero/wallet-open.jpg',
        price: 119900,
        mrp: 149900,
        color: 'Saddle Brown',
        colorHex: '#7C4D2B',
        sku: 'TG-WAL-CRD-OS',
        bestseller: true,
      }),
      makeProduct({
        name: 'Zip-Around Travel Wallet',
        slug: 'dev-sample-zip-around-travel-wallet',
        categoryId: catMap['leather-wallets']._id,
        image: '/images/hero/wallet.jpg',
        price: 219900,
        mrp: 269900,
        color: 'Chestnut',
        colorHex: '#8C5F44',
        sku: 'TG-WAL-ZIP-OS',
      }),

      // 3. Leather Belts (3)
      makeProduct({
        name: 'Cognac Heritage Dress Belt',
        slug: 'dev-sample-cognac-heritage-dress-belt',
        categoryId: catMap['leather-belts']._id,
        image: '/images/hero/belt.jpg',
        price: 199900,
        mrp: 249900,
        color: 'Cognac Brown',
        colorHex: '#7C4D2B',
        size: '32',
        material: 'Full-Grain Bridle Leather',
        sku: 'TG-BLT-COG-32',
        bestseller: true,
      }),
      makeProduct({
        name: 'Brushed Brass Reversible Belt',
        slug: 'dev-sample-brushed-brass-reversible-belt',
        categoryId: catMap['leather-belts']._id,
        image: '/images/hero/belt.jpg',
        price: 229900,
        mrp: 279900,
        color: 'Saddle Tan',
        colorHex: '#A66E44',
        size: '34',
        sku: 'TG-BLT-REV-34',
        featured: true,
      }),
      makeProduct({
        name: 'Minimalist Everyday Trouser Belt',
        slug: 'dev-sample-minimalist-everyday-belt',
        categoryId: catMap['leather-belts']._id,
        image: '/images/hero/belt.jpg',
        price: 169900,
        mrp: 199900,
        color: 'Espresso',
        colorHex: '#52372B',
        size: '32',
        sku: 'TG-BLT-MIN-32',
      }),

      // 4. Leather Backpacks (3)
      makeProduct({
        name: 'Caramel Atelier Rucksack',
        slug: 'dev-sample-caramel-atelier-rucksack',
        categoryId: catMap['leather-backpacks']._id,
        image: '/images/hero/backpack.jpg',
        price: 699900,
        mrp: 799900,
        color: 'Caramel Tan',
        colorHex: '#C59B82',
        size: '16-inch',
        sku: 'TG-BPK-CAR-16',
        featured: true,
        bestseller: true,
      }),
      makeProduct({
        name: 'Zero-Gravity Commuter Pack',
        slug: 'dev-sample-zero-gravity-commuter-pack',
        categoryId: catMap['leather-backpacks']._id,
        image: '/images/hero/backpack-open.jpg',
        price: 749900,
        mrp: 849900,
        color: 'Warm Cognac',
        colorHex: '#A8795C',
        size: '16-inch',
        sku: 'TG-BPK-COM-16',
      }),
      makeProduct({
        name: 'Slim Studio Daypack',
        slug: 'dev-sample-slim-studio-daypack',
        categoryId: catMap['leather-backpacks']._id,
        image: '/images/hero/backpack.jpg',
        price: 599900,
        mrp: 699900,
        color: 'Saddle Tan',
        colorHex: '#9C6D50',
        size: '14-inch',
        sku: 'TG-BPK-SLM-14',
      }),

      // 5. Laptop Bags (3)
      makeProduct({
        name: 'Executive Espresso Briefcase',
        slug: 'dev-sample-executive-espresso-briefcase',
        categoryId: catMap['laptop-bags']._id,
        image: '/images/hero/laptop-bag.jpg',
        price: 649900,
        mrp: 749900,
        color: 'Dark Espresso',
        colorHex: '#56392C',
        size: '16-inch',
        sku: 'TG-LAP-EXC-16',
        featured: true,
      }),
      makeProduct({
        name: 'Workday Architecture Folio',
        slug: 'dev-sample-workday-architecture-folio',
        categoryId: catMap['laptop-bags']._id,
        image: '/images/hero/laptop-bag-open.jpg',
        price: 549900,
        mrp: 629900,
        color: 'Espresso',
        colorHex: '#463E3A',
        size: '15-inch',
        sku: 'TG-LAP-FOL-15',
        bestseller: true,
      }),
      makeProduct({
        name: 'Padded MacBook Leather Sleeve',
        slug: 'dev-sample-padded-macbook-sleeve',
        categoryId: catMap['laptop-bags']._id,
        image: '/images/hero/laptop-bag.jpg',
        price: 299900,
        mrp: 349900,
        color: 'Cognac',
        colorHex: '#8C5F44',
        size: '14-inch',
        sku: 'TG-LAP-SLV-14',
      }),

      // 6. Travel Bags (2)
      makeProduct({
        name: 'Deccan Cabin Weekender Duffel',
        slug: 'dev-sample-deccan-cabin-weekender',
        categoryId: catMap['travel-bags']._id,
        image: '/images/hero/travel-bag.jpg',
        price: 899900,
        mrp: 1049900,
        color: 'Cognac',
        colorHex: '#9C6D50',
        size: '45L',
        sku: 'TG-TRV-WKD-45',
        featured: true,
        bestseller: true,
      }),
      makeProduct({
        name: 'Overnight Heritage Holdall',
        slug: 'dev-sample-overnight-heritage-holdall',
        categoryId: catMap['travel-bags']._id,
        image: '/images/hero/travel-bag.jpg',
        price: 799900,
        mrp: 929900,
        color: 'Saddle Brown',
        colorHex: '#654536',
        size: '38L',
        sku: 'TG-TRV-HLD-38',
      }),

      // 7. Leather Footwear (2)
      makeProduct({
        name: 'Hand-Lasted Penny Loafer',
        slug: 'dev-sample-hand-lasted-penny-loafer',
        categoryId: catMap['leather-footwear']._id,
        image: '/images/hero/footwear.jpg',
        price: 499900,
        mrp: 589900,
        color: 'Tan Blush',
        colorHex: '#D6B5A5',
        size: 'UK 8',
        material: 'Supple Calfskin & Stacked Leather Sole',
        sku: 'TG-FTW-PNY-08',
        bestseller: true,
      }),
      makeProduct({
        name: 'Artisan Suede-Lined Mule',
        slug: 'dev-sample-artisan-suede-lined-mule',
        categoryId: catMap['leather-footwear']._id,
        image: '/images/hero/footwear.jpg',
        price: 399900,
        mrp: 459900,
        color: 'Warm Tan',
        colorHex: '#BA8F74',
        size: 'UK 7',
        sku: 'TG-FTW-MUL-07',
      }),

      // 8. Leather Jackets (2)
      makeProduct({
        name: 'Heritage Lambskin Moto Jacket',
        slug: 'dev-sample-heritage-lambskin-moto-jacket',
        categoryId: catMap['leather-jackets']._id,
        image: '/images/hero/jacket.jpg',
        price: 1499900,
        mrp: 1799900,
        color: 'Dark Chocolate',
        colorHex: '#3E2A22',
        size: 'M',
        material: 'Full-Grain Drum-Dyed Lambskin',
        sku: 'TG-JKT-MOT-MD',
        featured: true,
      }),
      makeProduct({
        name: 'Tailored Atelier Bomber Jacket',
        slug: 'dev-sample-tailored-atelier-bomber',
        categoryId: catMap['leather-jackets']._id,
        image: '/images/hero/jacket.jpg',
        price: 1399900,
        mrp: 1649900,
        color: 'Espresso',
        colorHex: '#52372B',
        size: 'L',
        sku: 'TG-JKT-BMB-LG',
      }),

      // 9. Crossbody & Sling Bags (2)
      makeProduct({
        name: 'Everyday Ivory Crossbody',
        slug: 'dev-sample-everyday-ivory-crossbody',
        categoryId: catMap['crossbody-bags']._id,
        image: '/images/hero/handbag.jpg',
        price: 349900,
        mrp: 419900,
        color: 'Pastel Beige',
        colorHex: '#E8D5C4',
        size: 'Small',
        sku: 'TG-CRB-IVR-SM',
      }),
      makeProduct({
        name: 'Convertible Sling Pouch',
        slug: 'dev-sample-convertible-sling-pouch',
        categoryId: catMap['crossbody-bags']._id,
        image: '/images/hero/handbag-open.jpg',
        price: 299900,
        mrp: 359900,
        color: 'Cognac',
        colorHex: '#A8795C',
        size: 'Small',
        sku: 'TG-CRB-SLG-SM',
      }),

      // 10. Desk & Travel Accessories (2)
      makeProduct({
        name: 'Monogram Passport & Boarding Folio',
        slug: 'dev-sample-passport-boarding-folio',
        categoryId: catMap['leather-accessories']._id,
        image: '/images/hero/wallet-open.jpg',
        price: 179900,
        mrp: 219900,
        color: 'Espresso',
        colorHex: '#654536',
        sku: 'TG-ACC-PSP-OS',
      }),
      makeProduct({
        name: 'Snap-Corner Leather Valet Tray',
        slug: 'dev-sample-leather-valet-tray',
        categoryId: catMap['leather-accessories']._id,
        image: '/images/hero/wallet.jpg',
        price: 129900,
        mrp: 159900,
        color: 'Saddle Tan',
        colorHex: '#8C5F44',
        sku: 'TG-ACC-VLT-OS',
      }),
    ];

    for (const product of sampleProducts) {
      await Product.findOneAndUpdate({ slug: product.slug }, product, {
        upsert: true,
        new: true,
        runValidators: true,
      });
    }

    console.log(
      `[SEED] Development sample data seeded successfully (${CATEGORY_DEFS.length} categories, 1 size chart, ${sampleProducts.length} products).`
    );
  } finally {
    await disconnectDB();
  }
}

seedDevelopmentData().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
