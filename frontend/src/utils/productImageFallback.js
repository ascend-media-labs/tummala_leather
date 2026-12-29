const IMAGE_RULES = [
  { pattern: /wallet|cardholder|bifold/i, url: '/images/hero/wallet.jpg' },
  { pattern: /belt|strap/i, url: '/images/hero/belt.jpg' },
  { pattern: /backpack|rucksack/i, url: '/images/hero/backpack.jpg' },
  { pattern: /laptop|briefcase|sleeve/i, url: '/images/hero/laptop-bag.jpg' },
  { pattern: /travel|duffel|weekender/i, url: '/images/hero/travel-bag.jpg' },
  { pattern: /footwear|shoe|loafer|mule/i, url: '/images/hero/footwear.jpg' },
  { pattern: /jacket|outerwear|moto/i, url: '/images/hero/jacket.jpg' },
  { pattern: /bag|tote|handbag|satchel|crossbody/i, url: '/images/hero/handbag.jpg' },
];

const TRYON_RULES = [
  { pattern: /jacket|coat|outerwear|biker|bomber|moto/i, url: '/images/tryon/tryon-jacket.jpg' },
  { pattern: /backpack|rucksack/i, url: '/images/tryon/tryon-backpack.jpg' },
  { pattern: /crossbody|sling|shoulder|clutch|satchel/i, url: '/images/tryon/tryon-crossbody.jpg' },
  { pattern: /travel|duffel|weekender|luggage/i, url: '/images/collections/travel-carry-collection.jpg' },
  { pattern: /shoe|loafer|boot|footwear|mule|sandal|oxford/i, url: '/images/collections/travel-carry-collection.jpg' },
  { pattern: /laptop|briefcase|messenger|work/i, url: '/images/collections/mens-collection.jpg' },
  { pattern: /wallet|cardholder|bifold|belt|strap|buckle/i, url: '/images/collections/mens-collection.jpg' },
];

export function resolveInStyleImage(item) {
  const text = `${item?.category?.slug || ''} ${item?.category?.name || ''} ${item?.categorySlug || ''} ${item?.slug || ''} ${item?.name || ''}`;
  for (const rule of TRYON_RULES) {
    if (rule.pattern.test(text)) {
      return rule.url;
    }
  }
  return '/images/collections/womens-collection.jpg';
}

export function resolveLeatherImage(item) {
  const explicit = item?.images?.[0]?.url || item?.image?.url || item?.imageUrl;
  if (explicit) return explicit;

  const text = `${item?.category?.slug || ''} ${item?.categorySlug || ''} ${item?.slug || ''} ${item?.name || ''}`;
  for (const rule of IMAGE_RULES) {
    if (rule.pattern.test(text)) {
      return rule.url;
    }
  }
  return '/images/hero/handbag.jpg';
}
