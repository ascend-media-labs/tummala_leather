import { isDbReady } from '../config/db.js';
import { Category, Coupon, DeliveryCharge, Product, SiteSettings, SizeChart } from '../models/index.js';

export const STARTER_CATEGORIES = [
  {
    name: 'Leather Handbags',
    slug: 'leather-bags',
    description: 'Handcrafted leather totes, crossbodies, and satchels.',
    image: { url: '/images/hero/handbag.jpg', alt: 'Leather Handbags' },
    sortOrder: 1,
  },
  {
    name: 'Leather Wallets',
    slug: 'leather-wallets',
    description: 'Slim cardholders and bifold wallets in pastel & classic leather.',
    image: { url: '/images/hero/wallet.jpg', alt: 'Leather Wallets' },
    sortOrder: 2,
  },
  {
    name: 'Leather Belts',
    slug: 'leather-belts',
    description: 'Full-grain leather belts with brushed brass buckles.',
    image: { url: '/images/hero/belt.jpg', alt: 'Leather Belts' },
    sortOrder: 3,
  },
  {
    name: 'Leather Backpacks',
    slug: 'leather-backpacks',
    description: 'Structured full-grain rucksacks built for city & studio days.',
    image: { url: '/images/hero/backpack.jpg', alt: 'Leather Backpacks' },
    sortOrder: 4,
  },
  {
    name: 'Laptop Bags',
    slug: 'laptop-bags',
    description: 'Tailored leather briefcases and padded 16" laptop sleeves.',
    image: { url: '/images/hero/laptop-bag.jpg', alt: 'Laptop Bags' },
    sortOrder: 5,
  },
  {
    name: 'Travel Bags',
    slug: 'travel-bags',
    description: 'Spacious cabin weekender duffels with reinforced brass hardware.',
    image: { url: '/images/hero/travel-bag.jpg', alt: 'Travel Bags' },
    sortOrder: 6,
  },
  {
    name: 'Leather Footwear',
    slug: 'leather-footwear',
    description: 'Hand-lasted leather penny loafers and everyday mules.',
    image: { url: '/images/hero/footwear.jpg', alt: 'Leather Footwear' },
    sortOrder: 7,
  },
  {
    name: 'Leather Jackets',
    slug: 'leather-jackets',
    description: 'Supple lambskin and full-grain tailored outerwear.',
    image: { url: '/images/hero/jacket.jpg', alt: 'Leather Jackets' },
    sortOrder: 8,
  },
  {
    name: 'Crossbody & Sling Bags',
    slug: 'crossbody-bags',
    description: 'Compact hands-free leather slings and shoulder silhouettes.',
    image: { url: '/images/hero/handbag-open.jpg', alt: 'Crossbody & Sling Bags' },
    sortOrder: 9,
  },
  {
    name: 'Desk & Travel Accessories',
    slug: 'leather-accessories',
    description: 'Passport folios, valet trays, and leather key organizers.',
    image: { url: '/images/hero/wallet-open.jpg', alt: 'Desk & Travel Accessories' },
    sortOrder: 10,
  },
];

function buildProduct({
  name,
  slug,
  categoryId,
  image,
  extraImages = [],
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
  const images = [
    { url: image, alt: name, isPrimary: true },
    ...extraImages.map((url, i) => ({ url, alt: `${name} angle ${i + 2}`, isPrimary: false })),
  ];
  return {
    name,
    slug,
    category: categoryId,
    images,
    description: `Handcrafted ${name.toLowerCase()} in ${material.toLowerCase()} with solid antique brass hardware and soft cotton-twill lining.`,
    shortDescription: `${name} crafted in fine Indian leather.`,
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
      metaTitle: `${name} | Tummala Group`,
      metaDescription: `Shop ${name} handcrafted in India by Tummala Group.`,
    },
  };
}

export async function ensureStarterCatalog() {
  if (!isDbReady()) return { seeded: false, reason: 'db_not_ready' };

  const existingSettings = await SiteSettings.findOne({ key: 'default' });
  if (!existingSettings) {
    await SiteSettings.create({
      key: 'default',
      brandName: 'Tummala Group',
      tagline: 'Fine Leather Atelier',
      freeShippingThresholdPaise: 199900,
      defaultShippingFeePaise: 9900,
      taxRateBps: 1800,
      returnWindowDays: 7,
    });
  }

  const catMap = {};
  for (const def of STARTER_CATEGORIES) {
    let cat = await Category.findOne({ slug: def.slug });
    if (!cat) {
      cat = await Category.create({ ...def, isActive: true });
    } else if (!cat.name || !cat.image?.url) {
      cat = await Category.findOneAndUpdate(
        { slug: def.slug },
        {
          name: cat.name || def.name,
          description: cat.description || def.description,
          image: cat.image?.url ? cat.image : def.image,
          sortOrder: cat.sortOrder ?? def.sortOrder,
          isActive: true,
        },
        { new: true }
      );
    }
    catMap[def.slug] = cat;
  }

  // If the live DB already had 'wallets-cardholders', link wallet products there too
  const altWalletsCat = await Category.findOne({ slug: 'wallets-cardholders' });

  let bagChart = await SizeChart.findOne({ name: 'Standard Tote & Crossbody Chart' });
  if (!bagChart) {
    bagChart = await SizeChart.create({
      name: 'Standard Tote & Crossbody Chart',
      category: catMap['leather-bags']._id,
      unit: 'cm',
      columns: ['Size', 'Width', 'Height', 'Depth', 'Strap Drop'],
      rows: [
        { label: 'Mini', values: ['22', '16', '8', '55'] },
        { label: 'Medium', values: ['30', '24', '12', '28'] },
        { label: 'Large Tote', values: ['38', '30', '14', '26'] },
      ],
      measurementNotes: 'Measurements may vary by ±0.5 cm due to handcrafting.',
    });
  } else if (!Array.isArray(bagChart.columns) || bagChart.columns.length === 0) {
    bagChart = await SizeChart.findByIdAndUpdate(
      bagChart._id,
      {
        $set: {
          columns: ['Size', 'Width', 'Height', 'Depth', 'Strap Drop'],
          rows:
            Array.isArray(bagChart.rows) && bagChart.rows.length > 0
              ? bagChart.rows
              : [
                  { label: 'Mini', values: ['22', '16', '8', '55'] },
                  { label: 'Medium', values: ['30', '24', '12', '28'] },
                  { label: 'Large Tote', values: ['38', '30', '14', '26'] },
                ],
          measurementNotes:
            bagChart.measurementNotes ||
            'Measurements may vary by ±0.5 cm due to handcrafting.',
        },
      },
      { new: true }
    );
  }

  const extraSizeCharts = [
    {
      name: 'Artisanal Leather Belts Chart',
      category: catMap['leather-belts']?._id,
      unit: 'in / cm',
      columns: ['Belt Size', 'Waist (in)', 'Total Strap (cm)', 'Width (cm)'],
      rows: [
        { label: '30', values: ['28 - 30', '95', '3.5'] },
        { label: '32', values: ['30 - 32', '100', '3.5'] },
        { label: '34', values: ['32 - 34', '105', '3.5'] },
        { label: '36', values: ['34 - 36', '110', '3.5'] },
        { label: '38', values: ['36 - 38', '115', '3.5'] },
      ],
      measurementNotes: 'Order one size larger than your trouser waist size for an ideal center-hole fit.',
    },
    {
      name: 'Leather Footwear Size Chart',
      category: catMap['leather-footwear']?._id,
      unit: 'UK / cm',
      columns: ['UK / India', 'EU', 'US', 'Foot Length (cm)'],
      rows: [
        { label: 'UK 6', values: ['40', '7', '25.0'] },
        { label: 'UK 7', values: ['41', '8', '25.8'] },
        { label: 'UK 8', values: ['42', '9', '26.7'] },
        { label: 'UK 9', values: ['43', '10', '27.5'] },
        { label: 'UK 10', values: ['44', '11', '28.3'] },
      ],
      measurementNotes: 'Measure from heel to longest toe while standing.',
    },
    {
      name: 'Leather Jackets & Outerwear Chart',
      category: catMap['leather-jackets']?._id,
      unit: 'in',
      columns: ['Size', 'Chest (in)', 'Shoulder (in)', 'Sleeve (in)', 'Length (in)'],
      rows: [
        { label: 'S', values: ['38', '17.5', '24.5', '25.5'] },
        { label: 'M', values: ['40', '18.2', '25.0', '26.0'] },
        { label: 'L', values: ['42', '19.0', '25.5', '26.8'] },
        { label: 'XL', values: ['44', '19.8', '26.0', '27.5'] },
      ],
      measurementNotes: 'Full-grain lambskin molds slightly to your shoulders after 2–3 wears.',
    },
    {
      name: 'Laptop & Work Bags Fit Guide',
      category: catMap['laptop-bags']?._id,
      unit: 'cm',
      columns: ['Bag Size', 'Fits Laptop', 'Width', 'Height', 'Depth'],
      rows: [
        { label: '14-inch Slim', values: ['Up to 14"', '36', '27', '8'] },
        { label: '16-inch Executive', values: ['Up to 16"', '40', '30', '11'] },
        { label: 'Weekender Brief', values: ['Up to 16"', '44', '32', '16'] },
      ],
      measurementNotes: 'Includes padded suede-lined laptop compartment.',
    },
  ];

  for (const chartDef of extraSizeCharts) {
    const existingChart = await SizeChart.findOne({ name: chartDef.name });
    if (!existingChart) {
      await SizeChart.create(chartDef);
    }
  }

  const starterProducts = [
    // 1. Leather Handbags (3)
    buildProduct({
      name: 'Ivory Blossom Leather Tote',
      slug: 'ivory-blossom-leather-tote',
      categoryId: catMap['leather-bags']._id,
      image: '/images/hero/handbag.jpg',
      extraImages: ['/images/hero/handbag-open.jpg'],
      price: 499900,
      mrp: 599900,
      color: 'Cognac Tan',
      colorHex: '#A8795C',
      size: 'Large',
      sku: 'TG-BAG-001',
      featured: true,
      bestseller: true,
      sizeChart: bagChart._id,
    }),
    buildProduct({
      name: 'Atelier Structured Satchel',
      slug: 'atelier-structured-satchel',
      categoryId: catMap['leather-bags']._id,
      image: '/images/products/satchel-cognac.jpg',
      extraImages: ['/images/hero/handbag-open.jpg'],
      price: 549900,
      mrp: 649900,
      color: 'Warm Camel',
      colorHex: '#BA8F74',
      size: 'Medium',
      sku: 'TG-BAG-002',
      featured: true,
    }),
    buildProduct({
      name: 'Pastel Rose Top-Handle Bag',
      slug: 'pastel-rose-top-handle-bag',
      categoryId: catMap['leather-bags']._id,
      image: '/images/products/shoulder-tan.jpg',
      extraImages: ['/images/hero/handbag-open.jpg'],
      price: 449900,
      mrp: 529900,
      color: 'Blush Beige',
      colorHex: '#D6B5A5',
      size: 'Medium',
      sku: 'TG-BAG-003',
    }),

    // 2. Leather Wallets (3)
    buildProduct({
      name: 'Blush Beige Bifold Wallet',
      slug: 'blush-beige-bifold-wallet',
      categoryId: catMap['leather-wallets']._id,
      image: '/images/hero/wallet.jpg',
      extraImages: ['/images/hero/wallet-open.jpg'],
      price: 149900,
      mrp: 199900,
      color: 'Espresso',
      colorHex: '#654536',
      material: 'Nappa Calfskin Leather',
      sku: 'TG-WAL-001',
      featured: true,
    }),
    buildProduct({
      name: 'Heritage RFID Cardholder',
      slug: 'heritage-rfid-cardholder',
      categoryId: catMap['leather-wallets']._id,
      image: '/images/products/cardholder-espresso.jpg',
      extraImages: ['/images/hero/wallet-open.jpg'],
      price: 119900,
      mrp: 149900,
      color: 'Saddle Brown',
      colorHex: '#7C4D2B',
      sku: 'TG-WAL-002',
      bestseller: true,
    }),
    buildProduct({
      name: 'Zip-Around Travel Wallet',
      slug: 'zip-around-travel-wallet',
      categoryId: catMap['leather-wallets']._id,
      image: '/images/hero/wallet.jpg',
      price: 219900,
      mrp: 269900,
      color: 'Chestnut',
      colorHex: '#8C5F44',
      sku: 'TG-WAL-003',
    }),

    // 3. Leather Belts (3)
    buildProduct({
      name: 'Cognac Heritage Dress Belt',
      slug: 'cognac-heritage-dress-belt',
      categoryId: catMap['leather-belts']._id,
      image: '/images/hero/belt.jpg',
      price: 199900,
      mrp: 249900,
      color: 'Cognac Brown',
      colorHex: '#7C4D2B',
      size: '32',
      material: 'Full-Grain Bridle Leather',
      sku: 'TG-BEL-001',
      bestseller: true,
    }),
    buildProduct({
      name: 'Brushed Brass Reversible Belt',
      slug: 'brushed-brass-reversible-belt',
      categoryId: catMap['leather-belts']._id,
      image: '/images/hero/belt.jpg',
      price: 229900,
      mrp: 279900,
      color: 'Saddle Tan',
      colorHex: '#A66E44',
      size: '34',
      sku: 'TG-BEL-002',
      featured: true,
    }),
    buildProduct({
      name: 'Minimalist Everyday Trouser Belt',
      slug: 'minimalist-everyday-belt',
      categoryId: catMap['leather-belts']._id,
      image: '/images/hero/belt.jpg',
      price: 169900,
      mrp: 199900,
      color: 'Espresso',
      colorHex: '#52372B',
      size: '32',
      sku: 'TG-BEL-003',
    }),

    // 4. Leather Backpacks (3)
    buildProduct({
      name: 'Caramel Atelier Rucksack',
      slug: 'caramel-atelier-rucksack',
      categoryId: catMap['leather-backpacks']._id,
      image: '/images/hero/backpack.jpg',
      extraImages: ['/images/hero/backpack-open.jpg'],
      price: 699900,
      mrp: 799900,
      color: 'Caramel Tan',
      colorHex: '#C59B82',
      size: '16-inch',
      sku: 'TG-BAC-001',
      featured: true,
      bestseller: true,
    }),
    buildProduct({
      name: 'Zero-Gravity Commuter Pack',
      slug: 'zero-gravity-commuter-pack',
      categoryId: catMap['leather-backpacks']._id,
      image: '/images/hero/backpack-open.jpg',
      price: 749900,
      mrp: 849900,
      color: 'Warm Cognac',
      colorHex: '#A8795C',
      size: '16-inch',
      sku: 'TG-BAC-002',
    }),
    buildProduct({
      name: 'Slim Studio Daypack',
      slug: 'slim-studio-daypack',
      categoryId: catMap['leather-backpacks']._id,
      image: '/images/products/backpack-cream.jpg',
      extraImages: ['/images/hero/backpack-open.jpg'],
      price: 599900,
      mrp: 699900,
      color: 'Saddle Tan',
      colorHex: '#9C6D50',
      size: '14-inch',
      sku: 'TG-BAC-003',
    }),

    // 5. Laptop Bags (3)
    buildProduct({
      name: 'Executive Espresso Briefcase',
      slug: 'executive-espresso-briefcase',
      categoryId: catMap['laptop-bags']._id,
      image: '/images/hero/laptop-bag.jpg',
      extraImages: ['/images/hero/laptop-bag-open.jpg'],
      price: 649900,
      mrp: 749900,
      color: 'Dark Espresso',
      colorHex: '#56392C',
      size: '16-inch',
      sku: 'TG-LAP-001',
      featured: true,
    }),
    buildProduct({
      name: 'Workday Architecture Folio',
      slug: 'workday-architecture-folio',
      categoryId: catMap['laptop-bags']._id,
      image: '/images/hero/laptop-bag-open.jpg',
      price: 549900,
      mrp: 629900,
      color: 'Espresso',
      colorHex: '#463E3A',
      size: '15-inch',
      sku: 'TG-LAP-002',
      bestseller: true,
    }),
    buildProduct({
      name: 'Padded MacBook Leather Sleeve',
      slug: 'padded-macbook-sleeve',
      categoryId: catMap['laptop-bags']._id,
      image: '/images/hero/laptop-bag.jpg',
      price: 299900,
      mrp: 349900,
      color: 'Cognac',
      colorHex: '#8C5F44',
      size: '14-inch',
      sku: 'TG-LAP-003',
    }),

    // 6. Travel Bags (2)
    buildProduct({
      name: 'Deccan Cabin Weekender Duffel',
      slug: 'deccan-cabin-weekender',
      categoryId: catMap['travel-bags']._id,
      image: '/images/hero/travel-bag.jpg',
      price: 899900,
      mrp: 1049900,
      color: 'Cognac',
      colorHex: '#9C6D50',
      size: '45L',
      sku: 'TG-TRA-001',
      featured: true,
      bestseller: true,
    }),
    buildProduct({
      name: 'Overnight Heritage Holdall',
      slug: 'overnight-heritage-holdall',
      categoryId: catMap['travel-bags']._id,
      image: '/images/hero/travel-bag.jpg',
      price: 799900,
      mrp: 929900,
      color: 'Saddle Brown',
      colorHex: '#654536',
      size: '38L',
      sku: 'TG-TRA-002',
    }),

    // 7. Leather Footwear (2)
    buildProduct({
      name: 'Hand-Lasted Penny Loafer',
      slug: 'hand-lasted-penny-loafer',
      categoryId: catMap['leather-footwear']._id,
      image: '/images/hero/footwear.jpg',
      price: 499900,
      mrp: 589900,
      color: 'Tan Blush',
      colorHex: '#D6B5A5',
      size: 'UK 8',
      material: 'Supple Calfskin & Stacked Leather Sole',
      sku: 'TG-FOO-001',
      bestseller: true,
    }),
    buildProduct({
      name: 'Artisan Suede-Lined Mule',
      slug: 'artisan-suede-lined-mule',
      categoryId: catMap['leather-footwear']._id,
      image: '/images/hero/footwear.jpg',
      price: 399900,
      mrp: 459900,
      color: 'Warm Tan',
      colorHex: '#BA8F74',
      size: 'UK 7',
      sku: 'TG-FOO-002',
    }),

    // 8. Leather Jackets (2)
    buildProduct({
      name: 'Heritage Lambskin Moto Jacket',
      slug: 'heritage-lambskin-moto-jacket',
      categoryId: catMap['leather-jackets']._id,
      image: '/images/hero/jacket.jpg',
      price: 1499900,
      mrp: 1799900,
      color: 'Dark Chocolate',
      colorHex: '#3E2A22',
      size: 'M',
      material: 'Full-Grain Drum-Dyed Lambskin',
      sku: 'TG-JAC-001',
      featured: true,
    }),
    buildProduct({
      name: 'Tailored Atelier Bomber Jacket',
      slug: 'tailored-atelier-bomber',
      categoryId: catMap['leather-jackets']._id,
      image: '/images/hero/jacket.jpg',
      price: 1399900,
      mrp: 1649900,
      color: 'Espresso',
      colorHex: '#52372B',
      size: 'L',
      sku: 'TG-JAC-002',
    }),

    // 9. Crossbody & Sling Bags (2)
    buildProduct({
      name: 'Everyday Ivory Crossbody',
      slug: 'everyday-ivory-crossbody',
      categoryId: catMap['crossbody-bags']._id,
      image: '/images/products/shoulder-tan.jpg',
      extraImages: ['/images/hero/handbag-open.jpg'],
      price: 349900,
      mrp: 419900,
      color: 'Pastel Beige',
      colorHex: '#E8D5C4',
      size: 'Small',
      sku: 'TG-CRO-001',
    }),
    buildProduct({
      name: 'Convertible Sling Pouch',
      slug: 'convertible-sling-pouch',
      categoryId: catMap['crossbody-bags']._id,
      image: '/images/products/satchel-cognac.jpg',
      extraImages: ['/images/hero/handbag-open.jpg'],
      price: 299900,
      mrp: 359900,
      color: 'Cognac',
      colorHex: '#A8795C',
      size: 'Small',
      sku: 'TG-CRO-002',
    }),

    // 10. Desk & Travel Accessories (2)
    buildProduct({
      name: 'Monogram Passport & Boarding Folio',
      slug: 'passport-boarding-folio',
      categoryId: catMap['leather-accessories']._id,
      image: '/images/hero/wallet-open.jpg',
      price: 179900,
      mrp: 219900,
      color: 'Espresso',
      colorHex: '#654536',
      sku: 'TG-ACC-001',
    }),
    buildProduct({
      name: 'Snap-Corner Leather Valet Tray',
      slug: 'leather-valet-tray',
      categoryId: catMap['leather-accessories']._id,
      image: '/images/hero/wallet.jpg',
      price: 129900,
      mrp: 159900,
      color: 'Saddle Tan',
      colorHex: '#8C5F44',
      sku: 'TG-ACC-002',
    }),
  ];

  if (altWalletsCat) {
    starterProducts.push(
      buildProduct({
        name: 'Classic Bi-Fold Leather Cardholder',
        slug: 'classic-bifold-cardholder-wc',
        categoryId: altWalletsCat._id,
        image: '/images/hero/wallet.jpg',
        price: 139900,
        mrp: 179900,
        color: 'Espresso',
        colorHex: '#654536',
        sku: 'TG-WAL-004',
      })
    );
  }

  for (const product of starterProducts) {
    const existing = await Product.findOne({ slug: product.slug });
    if (!existing) {
      await Product.create(product);
    } else {
      const targetSku = product.variants[0].sku;
      const currentSku = existing.variants?.[0]?.sku || '';
      const needsSkuMigration = currentSku && !/^TG-[A-Z]{3}-\d{3}$/.test(currentSku);
      const needsUpdate =
        !existing.name ||
        !existing.category ||
        existing.status !== 'published' ||
        (existing.images?.length || 0) < product.images.length ||
        existing.images?.[0]?.url !== product.images[0].url ||
        needsSkuMigration;

      if (needsUpdate) {
        const updateDoc = {
          name: existing.name || product.name,
          category: existing.category || product.category,
          status: 'published',
          images: product.images,
        };
        if (needsSkuMigration && Array.isArray(existing.variants)) {
          updateDoc.productSku = targetSku;
          updateDoc.variants = existing.variants.map((v, idx) => ({
            ...v,
            sku: idx === 0 ? targetSku : idx === 1 ? `${targetSku}-ESP` : `${targetSku}-V${idx + 1}`,
          }));
        }
        await Product.findOneAndUpdate({ slug: product.slug }, updateDoc, { new: true });
      }
    }
  }

  // Ensure 2 starter coupons exist
  const starterCoupons = [
    {
      code: 'TUMMALA10',
      description: '10% off on orders above ₹1,999',
      discountType: 'percentage',
      discountValue: 10,
      minPurchasePaise: 199900,
      maxDiscountPaise: 150000,
      perUserLimit: 3,
      usageLimit: 500,
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2027-12-31T23:59:59Z'),
      isActive: true,
    },
    {
      code: 'ATELIER500',
      description: 'Flat ₹500 off on orders above ₹3,999',
      discountType: 'flat',
      discountValue: 50000,
      minPurchasePaise: 399900,
      perUserLimit: 3,
      usageLimit: 500,
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2027-12-31T23:59:59Z'),
      isActive: true,
    },
  ];

  const existingCouponsCount = await Coupon.countDocuments({ isArchived: { $ne: true } });
  if (existingCouponsCount < 2) {
    for (const c of starterCoupons) {
      const exists = await Coupon.findOne({ code: c.code });
      if (!exists) {
        await Coupon.create(c);
      }
    }
  }

  // Ensure starter state-wise delivery charges exist
  const existingDeliveryCount = await DeliveryCharge.countDocuments({});
  if (existingDeliveryCount === 0) {
    const starterStateCharges = [
      { stateName: 'Andhra Pradesh', chargePaise: 6000, freeAbovePaise: 199900, estimatedDaysMin: 2, estimatedDaysMax: 4, isActive: true },
      { stateName: 'Telangana', chargePaise: 6000, freeAbovePaise: 199900, estimatedDaysMin: 2, estimatedDaysMax: 4, isActive: true },
      { stateName: 'Karnataka', chargePaise: 7900, freeAbovePaise: 199900, estimatedDaysMin: 3, estimatedDaysMax: 5, isActive: true },
      { stateName: 'Tamil Nadu', chargePaise: 7900, freeAbovePaise: 199900, estimatedDaysMin: 3, estimatedDaysMax: 5, isActive: true },
      { stateName: 'Maharashtra', chargePaise: 9900, freeAbovePaise: 199900, estimatedDaysMin: 3, estimatedDaysMax: 6, isActive: true },
      { stateName: 'Delhi', chargePaise: 11900, freeAbovePaise: 249900, estimatedDaysMin: 4, estimatedDaysMax: 7, isActive: true },
      { stateName: 'Kerala', chargePaise: 8900, freeAbovePaise: 199900, estimatedDaysMin: 3, estimatedDaysMax: 6, isActive: true },
      { stateName: 'Gujarat', chargePaise: 9900, freeAbovePaise: 199900, estimatedDaysMin: 4, estimatedDaysMax: 6, isActive: true },
    ];
    for (const sc of starterStateCharges) {
      await DeliveryCharge.create(sc);
    }
  }

  return { seeded: true, categories: STARTER_CATEGORIES.length, products: starterProducts.length };
}
