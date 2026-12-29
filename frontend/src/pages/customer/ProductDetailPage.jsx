import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Share2,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SeoHead from '../../components/common/SeoHead.jsx';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Dialog,
  Input,
  ProductCard,
  SkeletonBox,
} from '../../components/common/index.js';
import { EmptyState, ErrorState } from '../../components/FeedbackStates.jsx';
import { selectIsAuthenticated } from '../../features/auth/authSlice.js';
import { addGuestItem } from '../../features/customer/guestCartSlice.js';
import {
  useAddToCartMutation,
  useGetProductBySlugQuery,
  useGetWishlistQuery,
  useLazyCheckPincodeQuery,
  useSubmitProductReviewMutation,
  useToggleWishlistMutation,
} from '../../features/customer/catalogApi.js';
import { buildUtmShareUrl } from '../../utils/utm.js';
import { trackAddToCart, trackViewItem } from '../../utils/analytics.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

const recolorCache = new Map();

function parseHexRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function useRecoloredProductImage(src, targetHex, baseHex, skipRecolor, mode = 'studio') {
  const cacheKey = `${mode}::${src}::${targetHex || ''}`;
  const [resolved, setResolved] = useState(() => {
    if (!src) return '';
    if (skipRecolor || !targetHex || targetHex === baseHex) return src;
    return recolorCache.get(cacheKey) || src;
  });

  useEffect(() => {
    if (!src || typeof document === 'undefined') {
      setResolved('');
      return undefined;
    }
    if (skipRecolor || !targetHex || targetHex === baseHex) {
      setResolved(src);
      return undefined;
    }
    if (recolorCache.has(cacheKey)) {
      setResolved(recolorCache.get(cacheKey));
      return undefined;
    }

    const targetRgb = parseHexRgb(targetHex);
    if (!targetRgb) {
      setResolved(src);
      return undefined;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = mode === 'tryon' ? 960 : 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const visited = new Uint8Array(w * h);

        if (mode === 'studio') {
          // 1. Sample 8 border points (4 corners + 4 midpoints) to capture studio wall, shadows & floor
          const sampleCoords = [
            [4, 4],
            [w - 5, 4],
            [4, h - 5],
            [w - 5, h - 5],
            [Math.floor(w / 2), 4],
            [Math.floor(w / 2), h - 5],
            [4, Math.floor(h / 2)],
            [w - 5, Math.floor(h / 2)],
          ];
          const bgSamples = sampleCoords.map(([sx, sy]) => {
            const p = (Math.max(0, Math.min(h - 1, sy)) * w + Math.max(0, Math.min(w - 1, sx))) * 4;
            return [data[p], data[p + 1], data[p + 2]];
          });

          const minBgDist = (r, g, b) => {
            let minD = 999;
            for (const [sr, sg, sb] of bgSamples) {
              const d = Math.sqrt((r - sr) ** 2 + (g - sg) ** 2 + (b - sb) ** 2);
              if (d < minD) minD = d;
            }
            return minD;
          };

          const queue = new Int32Array(w * h);
          let head = 0;
          let tail = 0;

          const isBg = (idx) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const dist = minBgDist(r, g, b);
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            return dist < 44 || (luma > 168 && sat < 36 && dist < 85);
          };

          for (let x = 0; x < w; x += 1) {
            const t = x;
            const b = (h - 1) * w + x;
            if (!visited[t] && isBg(t)) {
              visited[t] = 1;
              queue[tail++] = t;
            }
            if (!visited[b] && isBg(b)) {
              visited[b] = 1;
              queue[tail++] = b;
            }
          }
          for (let y = 1; y < h - 1; y += 1) {
            const l = y * w;
            const r = y * w + (w - 1);
            if (!visited[l] && isBg(l)) {
              visited[l] = 1;
              queue[tail++] = l;
            }
            if (!visited[r] && isBg(r)) {
              visited[r] = 1;
              queue[tail++] = r;
            }
          }
          while (head < tail) {
            const curr = queue[head++];
            const cx = curr % w;
            const cy = (curr - cx) / w;
            if (cx > 0 && !visited[curr - 1] && isBg(curr - 1)) {
              visited[curr - 1] = 1;
              queue[tail++] = curr - 1;
            }
            if (cx < w - 1 && !visited[curr + 1] && isBg(curr + 1)) {
              visited[curr + 1] = 1;
              queue[tail++] = curr + 1;
            }
            if (cy > 0 && !visited[curr - w] && isBg(curr - w)) {
              visited[curr - w] = 1;
              queue[tail++] = curr - w;
            }
            if (cy < h - 1 && !visited[curr + w] && isBg(curr + w)) {
              visited[curr + w] = 1;
              queue[tail++] = curr + w;
            }
          }

          // Also store minBgDist check for enclosed holes (e.g. inside bag strap loops)
          for (let i = 0; i < w * h; i += 1) {
            if (visited[i]) continue;
            const p = i * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (luma > 165 && sat < 38 && minBgDist(r, g, b) < 42) {
              visited[i] = 1;
            }
          }
        }

        const isJacketTryOn = mode === 'tryon' && /jacket/i.test(src);

        // 2. Smooth per-pixel leather weight (prevents hard-cutoff speckles on highlights)
        const getLeatherWeight = (idx, r, g, b) => {
          if (visited[idx]) return 0;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;

          if (mode === 'tryon') {
            const y = Math.floor(idx / w);
            // Protect face/upper portrait in non-jacket try-on shots
            if (!isJacketTryOn && y < h * 0.34) return 0;
            // Warm leather chromaticity check (excludes grey knit, cream trousers, stone walls)
            if (r < g || g < b - 4 || luma > 182 || luma < 18) return 0;
            const warmth = r - b;
            if (warmth < 18 || sat < 18) return 0;
            return Math.min(1, (warmth - 18) / 22) * Math.min(1, (sat - 18) / 18);
          }

          // Studio mode: protect neutral silver/white stitching & floor shadows smoothly
          if (sat < 10 && luma > 88) return 0;
          if (sat < 18 && luma > 125) return (sat - 10) / 8;
          // Protect gleaming yellow-gold brass buckles only when strongly golden
          if (r > 165 && g > 130 && r - b > 75 && g - b > 50 && luma > 138) return 0.15;
          return 1;
        };

        let lumSum = 0;
        let lumWeightSum = 0;
        for (let i = 0; i < w * h; i += 1) {
          const p = i * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const weight = getLeatherWeight(i, r, g, b);
          if (weight > 0.2) {
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            lumSum += luma * weight;
            lumWeightSum += weight;
          }
        }
        const meanLum = lumWeightSum > 0 ? lumSum / lumWeightSum : 108;

        // 3. Smoothly recolor leather pixels with natural highlight roll-off
        for (let i = 0; i < w * h; i += 1) {
          const p = i * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const weight = getLeatherWeight(i, r, g, b);
          if (weight <= 0) continue;

          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const rawRatio = luma / Math.max(36, meanLum);
          const ratio = Math.pow(Math.min(1.65, Math.max(0.15, rawRatio)), 0.88);
          const tr = Math.min(255, Math.max(0, targetRgb.r * ratio));
          const tg = Math.min(255, Math.max(0, targetRgb.g * ratio));
          const tb = Math.min(255, Math.max(0, targetRgb.b * ratio));

          const blend = 0.88 * weight;
          data[p] = Math.round(tr * blend + r * (1 - blend));
          data[p + 1] = Math.round(tg * blend + g * (1 - blend));
          data[p + 2] = Math.round(tb * blend + b * (1 - blend));
        }

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        recolorCache.set(cacheKey, outUrl);
        if (!cancelled) setResolved(outUrl);
      } catch {
        if (!cancelled) setResolved(src);
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, targetHex, baseHex, skipRecolor, mode, cacheKey]);

  return resolved;
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const { data, isLoading, isError, refetch } = useGetProductBySlugQuery(slug);
  const { data: wishlistData } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const [toggleWishlist] = useToggleWishlistMutation();
  const [addToCart, { isLoading: addingToCart }] = useAddToCartMutation();
  const [checkPincode, { data: pincodeData, isFetching: checkingPincode, error: pincodeError }] =
    useLazyCheckPincodeQuery();

  const product = data?.data?.product;
  const reviews = data?.data?.reviews || [];
  const relatedProducts = data?.data?.relatedProducts || [];

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomImageUrl, setZoomImageUrl] = useState(null);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [pincode, setPincode] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submitReview, { isLoading: submittingReview }] = useSubmitProductReviewMutation();

  const variants = useMemo(
    () => (product?.variants || []).filter((v) => v.isActive !== false),
    [product]
  );

  useEffect(() => {
    if (!variants.length) return;
    const firstAvailable =
      variants.find((v) => v.stock - v.reservedStock > 0) || variants[0];
    setSelectedColor(firstAvailable.color);
    setSelectedSize(firstAvailable.size);
    setQuantity(1);
  }, [variants]);

  const colors = useMemo(() => {
    const map = new Map();
    for (const v of variants) {
      if (!map.has(v.color)) {
        map.set(v.color, {
          color: v.color,
          colorHex: v.colorHex || '#A8795C',
          hasStock: variants.some(
            (item) => item.color === v.color && item.stock - item.reservedStock > 0
          ),
        });
      }
    }
    return Array.from(map.values());
  }, [variants]);

  const sizesForColor = useMemo(() => {
    const sizeMap = new Map();
    for (const v of variants) {
      if (!sizeMap.has(v.size)) {
        const match = variants.find(
          (item) => item.color === selectedColor && item.size === v.size
        );
        const available = match ? match.stock - match.reservedStock > 0 : false;
        sizeMap.set(v.size, { size: v.size, available, existsForColor: Boolean(match) });
      }
    }
    return Array.from(sizeMap.values());
  }, [variants, selectedColor]);

  const activeVariant = useMemo(
    () =>
      variants.find((v) => v.color === selectedColor && v.size === selectedSize) ||
      variants.find((v) => v.color === selectedColor) ||
      variants[0],
    [variants, selectedColor, selectedSize]
  );

  const availableStock = activeVariant
    ? Math.max(0, activeVariant.stock - activeVariant.reservedStock)
    : 0;

  useEffect(() => {
    if (product?._id && activeVariant?.sku) {
      trackViewItem(product, activeVariant);
    }
  }, [product?._id, activeVariant?.sku]);

  const isWishlisted = useMemo(
    () =>
      Boolean(
        product &&
          (wishlistData?.data?.items || []).some(
            (i) => (i.product?._id || i.product) === product._id
          )
      ),
    [wishlistData, product]
  );

  const rawBaseUrl =
    activeVariant?.images?.[0]?.url ||
    product?.images?.[0]?.url ||
    (product ? resolveLeatherImage(product) : '');
  const recoloredUrl = useRecoloredProductImage(
    rawBaseUrl,
    activeVariant?.colorHex,
    variants[0]?.colorHex,
    Boolean(activeVariant?.images?.length > 0),
    'studio'
  );

  const tryOnBaseUrl = useMemo(() => {
    const searchStr = `${product?.name || ''} ${product?.slug || ''} ${
      product?.category?.slug || ''
    } ${product?.category?.name || ''}`.toLowerCase();
    if (/jacket|coat|outerwear|biker|bomber/.test(searchStr)) {
      return '/images/tryon/tryon-jacket.jpg';
    }
    if (/backpack|rucksack/.test(searchStr)) {
      return '/images/tryon/tryon-backpack.jpg';
    }
    if (/crossbody|sling|shoulder|clutch|satchel/.test(searchStr)) {
      return '/images/tryon/tryon-crossbody.jpg';
    }
    if (/travel|duffel|weekender|luggage/.test(searchStr)) {
      return '/images/collections/travel-carry-collection.jpg';
    }
    if (/shoe|loafer|boot|footwear|mule|sandal|oxford/.test(searchStr)) {
      return '/images/collections/travel-carry-collection.jpg';
    }
    if (/laptop|briefcase|messenger|work/.test(searchStr)) {
      return '/images/collections/mens-collection.jpg';
    }
    if (/wallet|cardholder|bifold|belt|buckle/.test(searchStr)) {
      return '/images/collections/mens-collection.jpg';
    }
    return '/images/collections/womens-collection.jpg';
  }, [product]);

  const recoloredTryOnUrl = useRecoloredProductImage(
    tryOnBaseUrl,
    activeVariant?.colorHex,
    variants[0]?.colorHex,
    false,
    'tryon'
  );

  const galleryImages = useMemo(() => {
    const baseUrl = recoloredUrl || rawBaseUrl;
    const baseAlt = product?.name?.replace('[DEV SAMPLE] ', '') || 'Leather piece';
    if (!baseUrl) return [];

    // Ensure a 4-panel 2x2 studio gallery (sharp native resolution + on-model try-on panel)
    const cropStyles = [
      'object-cover object-center',
      'object-cover object-center -scale-x-100',
      'object-cover object-[35%_55%]',
      'object-cover object-top',
    ];

    const isDefaultColor =
      !activeVariant?.colorHex || activeVariant.colorHex === variants[0]?.colorHex;
    const result = [];
    for (let i = 0; i < 4; i += 1) {
      if (i === 3) {
        result.push({
          url: recoloredTryOnUrl || tryOnBaseUrl,
          alt: `${baseAlt} on model try-on`,
          imgClass: 'object-cover object-top',
          isTryOn: true,
        });
        continue;
      }
      const source =
        activeVariant?.images?.[i] ||
        (activeVariant?.images?.length ? null : product?.images?.[i]);
      const tileUrl = !isDefaultColor && !activeVariant?.images?.length
        ? recoloredUrl
        : source?.url || baseUrl;
      result.push({
        url: tileUrl,
        alt: source?.alt || `${baseAlt} view ${i + 1}`,
        imgClass: source?.url ? 'object-cover object-center' : cropStyles[i],
        isTryOn: false,
      });
    }
    return result;
  }, [activeVariant, variants, product, recoloredUrl, rawBaseUrl, recoloredTryOnUrl, tryOnBaseUrl]);

  const handleSelectColor = (colorObj) => {
    if (!colorObj.hasStock) return;
    setSelectedColor(colorObj.color);
    const matchingSize = variants.find(
      (v) =>
        v.color === colorObj.color &&
        v.size === selectedSize &&
        v.stock - v.reservedStock > 0
    );
    if (!matchingSize) {
      const firstAvail = variants.find(
        (v) => v.color === colorObj.color && v.stock - v.reservedStock > 0
      );
      if (firstAvail) setSelectedSize(firstAvail.size);
    }
    setQuantity(1);
  };

  const handleAddToCart = async (redirectToCart = false) => {
    if (!activeVariant || availableStock < 1) {
      toast.error('Selected variant is out of stock');
      return;
    }
    if (!isAuthenticated) {
      dispatch(
        addGuestItem({
          productId: product._id,
          variantSku: activeVariant.sku,
          quantity,
          productName: product.name,
          productSlug: product.slug,
          unitPricePaise: activeVariant.sellingPricePaise,
        })
      );
      toast.success(`Added ${product.name} to your bag`);
      trackAddToCart(product, activeVariant, quantity);
      if (redirectToCart) navigate('/cart');
      return;
    }
    try {
      await addToCart({
        productId: product._id,
        variantSku: activeVariant.sku,
        quantity,
      }).unwrap();
      toast.success(`Added ${product.name} to your bag`);
      trackAddToCart(product, activeVariant, quantity);
      if (redirectToCart) {
        navigate('/cart');
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to add item to bag');
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      toast('Please sign in to save items to your wishlist');
      navigate('/login');
      return;
    }
    try {
      const res = await toggleWishlist({
        productId: product._id,
        variantSku: activeVariant?.sku,
      }).unwrap();
      toast.success(res.message);
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to update wishlist');
    }
  };

  const handlePincodeCheck = (e) => {
    e.preventDefault();
    checkPincode(pincode.trim());
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      toast.error('Please enter your review comment');
      return;
    }
    try {
      const res = await submitReview({
        productId: product._id,
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      }).unwrap();
      toast.success(res.message || 'Review submitted for moderation');
      setReviewTitle('');
      setReviewComment('');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to submit review');
    }
  };

  const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const whatsappEnquiryUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello Tummala Group, I have an enquiry about ${product?.name || 'this leather product'} (SKU: ${
      activeVariant?.sku || ''
    }).`
  )}`;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <SkeletonBox className="aspect-[4/5]" />
            <SkeletonBox className="aspect-[4/5]" />
          </div>
          <div className="space-y-4 lg:col-span-5">
            <SkeletonBox className="h-8 w-3/4" />
            <SkeletonBox className="h-6 w-1/3" />
            <SkeletonBox className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <ErrorState
          title="Product not found"
          message="This piece may be unavailable or the backend is offline."
          onRetry={refetch}
        />
      </div>
    );
  }

  const discountPct =
    activeVariant && activeVariant.regularPricePaise > activeVariant.sellingPricePaise
      ? Math.round(
          ((activeVariant.regularPricePaise - activeVariant.sellingPricePaise) /
            activeVariant.regularPricePaise) *
            100
        )
      : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={product.seo?.metaTitle || `${product.name} — Tummala Group`}
        description={product.seo?.metaDescription || product.shortDescription || product.description}
        canonicalPath={`/product/${product.slug}`}
        ogType="product"
        ogImage={product.images?.[0]?.url}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: product.shortDescription || product.description,
            image: (product.images || []).map((img) => img.url).filter(Boolean),
            sku: activeVariant?.sku,
            brand: { '@type': 'Brand', name: 'Tummala Group' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: typeof activeVariant?.sellingPricePaise === 'number'
                ? (activeVariant.sellingPricePaise / 100).toFixed(2)
                : undefined,
              availability:
                activeVariant && activeVariant.stock - activeVariant.reservedStock > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
              { '@type': 'ListItem', position: 2, name: 'Shop', item: '/shop' },
              { '@type': 'ListItem', position: 3, name: product.name },
            ],
          },
        ]}
      />

      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/shop' },
          ...(product.category
            ? [{ label: product.category.name, to: `/category/${product.category.slug}` }]
            : []),
          { label: product.name },
        ]}
      />

      <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Clean 2x2 Studio Image Gallery */}
        <div className="lg:col-span-7">
          {galleryImages.length > 0 ? (
            <div className="grid grid-cols-2 gap-1.5">
              {galleryImages.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setZoomImageUrl(img.url)}
                  className="group relative aspect-[4/5] overflow-hidden bg-[#F7F6F4] text-left"
                >
                  <img
                    src={img.url}
                    alt={img.alt || `${product.name} view ${idx + 1}`}
                    className={`h-full w-full transition-all duration-500 group-hover:scale-105 ${
                      img.imgClass || 'object-cover object-center'
                    }`}
                  />
                  {img.isTryOn && (
                    <span className="absolute left-3 top-3 rounded-full bg-espresso-900/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-ivory-50 backdrop-blur-sm">
                      On Model • Styled Fit
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-ivory-50/90 text-espresso-900 opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex aspect-[4/5] items-center justify-center border border-dashed border-beige-300 bg-ivory-50 p-10 text-center">
              <div>
                <p className="font-serif text-2xl italic text-leather-600">{product.name}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Sticky Minimal Luxury Product Details */}
        <div className="lg:col-span-5">
          <div className="space-y-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-2">
            <div className="border-b border-beige-200 pb-5">
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-sans text-3xl font-semibold tracking-tight text-espresso-900 sm:text-4xl">
                  {product.name?.replace('[DEV SAMPLE] ', '')}
                </h1>
                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-label="Toggle wishlist"
                  className="rounded-full border border-beige-200 p-2.5 text-espresso-800 transition-colors hover:bg-beige-100"
                >
                  <Heart
                    className={`h-5 w-5 ${isWishlisted ? 'fill-leather-600 text-leather-600' : ''}`}
                  />
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-3">
                <span className="text-lg font-medium text-espresso-800">
                  {formatInr(activeVariant?.sellingPricePaise)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-sm text-espresso-600 line-through">
                      {formatInr(activeVariant?.regularPricePaise)}
                    </span>
                    <Badge variant="rose">{discountPct}% OFF</Badge>
                  </>
                )}
              </div>

              <div className="mt-2 flex items-center gap-2.5 text-xs text-espresso-600">
                {availableStock > 0 ? (
                  <span className="font-medium text-pastel-sage">
                    In Stock ({availableStock} available)
                  </span>
                ) : (
                  <span className="font-medium text-pastel-terracotta">Out of Stock</span>
                )}
              </div>
            </div>

            {/* Color Selection */}
            <div>
              <p className="text-sm text-espresso-700">
                Color{' '}
                <span className="ml-2 font-medium text-espresso-900">{selectedColor}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                {colors.map((c) => {
                  const active = selectedColor === c.color;
                  return (
                    <button
                      key={c.color}
                      type="button"
                      disabled={!c.hasStock}
                      onClick={() => handleSelectColor(c)}
                      title={c.hasStock ? c.color : `${c.color} (Out of stock)`}
                      aria-label={`Select color ${c.color}`}
                      className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                        active
                          ? 'ring-2 ring-espresso-900 ring-offset-2 ring-offset-ivory-100'
                          : 'border-beige-300'
                      } ${!c.hasStock ? 'cursor-not-allowed opacity-40' : 'hover:scale-105'}`}
                      style={{ backgroundColor: c.colorHex }}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-ivory-50 drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selection + Size Chart */}
            {sizesForColor.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-espresso-700">
                    Size <span className="ml-2 font-medium text-espresso-900">{selectedSize}</span>
                  </p>
                  {product.sizeChart && (
                    <button
                      type="button"
                      onClick={() => setSizeChartOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-leather-600 hover:underline"
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      Size Chart
                    </button>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {sizesForColor.map((s) => {
                    const active = selectedSize === s.size;
                    const disabled = !s.existsForColor || !s.available;
                    return (
                      <button
                        key={s.size}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedSize(s.size);
                          setQuantity(1);
                        }}
                        className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-espresso-900 bg-espresso-900 text-ivory-50'
                            : 'border-beige-300 bg-ivory-50 text-espresso-900 hover:bg-beige-100'
                        } ${disabled ? 'cursor-not-allowed line-through opacity-40' : ''}`}
                      >
                        {s.size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Full-Pill Add to Cart + Express Buy Now */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-12 items-center rounded-full border border-beige-300 bg-ivory-50 px-1.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="p-2.5 text-espresso-800 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-medium text-espresso-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(availableStock || 1, q + 1))}
                    disabled={quantity >= availableStock}
                    aria-label="Increase quantity"
                    className="p-2.5 text-espresso-800 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={availableStock < 1 || addingToCart}
                  onClick={() => handleAddToCart(false)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-espresso-900 px-6 text-sm font-medium text-ivory-50 transition-colors hover:bg-leather-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {addingToCart
                    ? 'Adding...'
                    : availableStock < 1
                      ? 'Out of Stock'
                      : 'Add to cart'}
                </button>
              </div>

              <button
                type="button"
                disabled={availableStock < 1 || addingToCart}
                onClick={() => handleAddToCart(true)}
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-espresso-900 px-6 text-sm font-medium text-ivory-50 transition-colors hover:bg-espresso-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Buy Now • UPI / Card
              </button>

              <div className="flex items-center justify-center gap-4 pt-1 text-xs text-espresso-700">
                <a
                  href={whatsappEnquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-espresso-900 hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Enquire on WhatsApp
                </a>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => {
                    const shareUrl = buildUtmShareUrl(
                      `/product/${product.slug}`,
                      'social_share',
                      'product_detail'
                    );
                    navigator.clipboard?.writeText(shareUrl);
                    toast.success('UTM-tagged product link copied!');
                  }}
                  className="inline-flex items-center gap-1 hover:text-espresso-900 hover:underline"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share link
                </button>
              </div>
            </div>

            {/* Clean Editorial Description */}
            {product.description && (
              <p className="border-t border-beige-200 pt-5 text-sm leading-relaxed text-espresso-700">
                {product.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Delivery Check & Material Care */}
      <section className="mt-10 grid gap-6 border-t border-beige-200 pt-8 md:grid-cols-2">
        <form
          onSubmit={handlePincodeCheck}
          className="rounded-2xl border border-beige-200 bg-ivory-50 p-5"
        >
          <label className="flex items-center gap-1.5 text-xs font-semibold text-espresso-900">
            <Truck className="h-4 w-4 text-leather-600" />
            Check Pan-India Delivery
          </label>
          <div className="mt-2.5 flex gap-2">
            <Input
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="Enter 6-digit pincode (e.g. 500033)"
              maxLength={6}
            />
            <Button type="submit" variant="secondary" isLoading={checkingPincode}>
              Check
            </Button>
          </div>
          {pincodeData?.data && (
            <p className="mt-2 text-xs text-pastel-sage">
              Estimated delivery to {pincodeData.data.pincode} in{' '}
              {pincodeData.data.estimatedDaysMin}–{pincodeData.data.estimatedDaysMax} business days.
            </p>
          )}
          {pincodeError && (
            <p className="mt-2 text-xs text-pastel-terracotta">
              {pincodeError?.data?.message || 'Invalid pincode'}
            </p>
          )}
        </form>

        <div className="rounded-2xl border border-beige-200 bg-ivory-50 p-5 text-sm leading-relaxed text-espresso-700">
          <h3 className="font-serif text-base font-semibold text-espresso-900">
            Material &amp; Care
          </h3>
          <p className="mt-2 text-xs">
            <strong>Leather:</strong> {product.leatherMaterial}
          </p>
          {product.careInstructions && (
            <p className="mt-1.5 text-xs">
              <strong>Care:</strong> {product.careInstructions}
            </p>
          )}
        </div>
      </section>

      {/* Reviews */}
      <section className="mt-16 border-t border-beige-200 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold text-espresso-900">Customer Reviews</h2>
          {product.ratingsCount > 0 && (
            <Badge variant="tan">
              {product.ratingsAverage} ★ ({product.ratingsCount} verified)
            </Badge>
          )}
        </div>

        {isAuthenticated && (
          <Card className="mt-6 max-w-xl p-5">
            <h3 className="font-serif text-lg font-semibold text-espresso-900">
              Write a Review (Verified Purchasers)
            </h3>
            <form onSubmit={handleReviewSubmit} className="mt-3 space-y-3">
              <div className="flex items-center gap-2 text-xs">
                <span>Rating:</span>
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setReviewRating(num)}
                    className={`rounded-lg px-2.5 py-1 font-medium ${
                      reviewRating === num
                        ? 'bg-espresso-900 text-ivory-50'
                        : 'bg-beige-100 text-espresso-800'
                    }`}
                  >
                    {num} ★
                  </button>
                ))}
              </div>
              <Input
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Review headline (optional)"
              />
              <Input
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with the leather craftsmanship..."
                required
              />
              <Button type="submit" variant="secondary" size="sm" isLoading={submittingReview}>
                Submit Review
              </Button>
            </form>
          </Card>
        )}

        {reviews.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No Reviews Yet"
              description="Verified customer reviews for this piece will appear here."
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {reviews.map((rev) => (
              <Card key={rev._id} className="p-5">
                <div className="flex items-center gap-1 text-leather-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                {rev.title && <h3 className="mt-2 font-serif text-base font-semibold">{rev.title}</h3>}
                <p className="mt-1 text-xs text-espresso-700">{rev.comment}</p>
                <p className="mt-3 text-[11px] font-medium text-espresso-900">
                  — {rev.user?.name || 'Verified Buyer'}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-beige-200 pt-12">
          <h2 className="mb-6 text-2xl font-semibold text-espresso-900">You May Also Like</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      <Dialog
        open={Boolean(zoomImageUrl)}
        onClose={() => setZoomImageUrl(null)}
        title={product.name}
        maxWidth="max-w-3xl"
      >
        {zoomImageUrl && (
          <img
            src={zoomImageUrl}
            alt={product.name}
            className="max-h-[75vh] w-full rounded-xl object-contain"
          />
        )}
      </Dialog>

      {/* Dynamic Size Chart Modal */}
      <Dialog
        open={sizeChartOpen}
        onClose={() => setSizeChartOpen(false)}
        title={product.sizeChart?.name || 'Size Chart'}
        description={product.sizeChart?.measurementNotes}
        maxWidth="max-w-2xl"
      >
        {product.sizeChart && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-beige-200 bg-beige-100/70">
                <tr>
                  {(product.sizeChart.columns || []).map((col) => (
                    <th key={col} className="px-3 py-2 font-semibold text-espresso-900">
                      {col} ({product.sizeChart.unit})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {(product.sizeChart.rows || []).map((row) => (
                  <tr key={row.label}>
                    <td className="px-3 py-2 font-medium text-espresso-900">{row.label}</td>
                    {(row.values || []).map((val, idx) => (
                      <td key={idx} className="px-3 py-2 text-espresso-700">
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Dialog>
    </div>
  );
}
