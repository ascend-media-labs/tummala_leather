const CONSENT_STORAGE_KEY = 'tummala_cookie_consent';
const TRACKED_PURCHASES_KEY = 'tummala_ga_tracked_purchases';
const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';

let gaInitialized = false;

export function getStoredCookieConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveCookieConsent(consent) {
  if (typeof window === 'undefined') return null;
  const payload = {
    essential: true,
    analytics: Boolean(consent?.analytics),
    marketing: Boolean(consent?.marketing),
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }

  if (payload.analytics) {
    initGoogleAnalytics();
  }
  return payload;
}

export function hasAnalyticsConsent() {
  const consent = getStoredCookieConsent();
  return Boolean(consent?.analytics);
}

export function initGoogleAnalytics() {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID || !hasAnalyticsConsent()) {
    return false;
  }

  if (!gaInitialized) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    if (!document.querySelector(`script[data-ga-id="${GA_MEASUREMENT_ID}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
      script.dataset.gaId = GA_MEASUREMENT_ID;
      document.head.appendChild(script);
    }

    gaInitialized = true;
  }

  return true;
}

function sendGaEvent(eventName, params) {
  if (!hasAnalyticsConsent()) return false;
  if (GA_MEASUREMENT_ID && !gaInitialized) {
    initGoogleAnalytics();
  }
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
    return true;
  }
  return false;
}

function toGaItem(item, index = 0) {
  const pricePaise = item?.sellingPricePaise ?? item?.unitPricePaise ?? 0;
  return {
    item_id: String(item?.sku || item?.productId || item?._id || ''),
    item_name: String(item?.name || item?.productName || 'Leather Product'),
    item_category: String(item?.categoryName || item?.category?.name || 'Leather Goods'),
    item_variant: [item?.color, item?.size].filter(Boolean).join(' / ') || undefined,
    price: Number((pricePaise / 100).toFixed(2)),
    quantity: Number(item?.quantity || 1),
    index,
  };
}

export function trackViewItem(product, variant) {
  if (!product) return false;
  return sendGaEvent('view_item', {
    currency: 'INR',
    value: Number(((variant?.sellingPricePaise || 0) / 100).toFixed(2)),
    items: [
      toGaItem({
        productId: product._id,
        sku: variant?.sku,
        name: product.name,
        categoryName: product.category?.name,
        color: variant?.color,
        size: variant?.size,
        sellingPricePaise: variant?.sellingPricePaise,
        quantity: 1,
      }),
    ],
  });
}

export function trackAddToCart(product, variant, quantity = 1) {
  if (!product) return false;
  const unitPrice = variant?.sellingPricePaise || 0;
  return sendGaEvent('add_to_cart', {
    currency: 'INR',
    value: Number(((unitPrice * quantity) / 100).toFixed(2)),
    items: [
      toGaItem({
        productId: product._id,
        sku: variant?.sku,
        name: product.name,
        categoryName: product.category?.name,
        color: variant?.color,
        size: variant?.size,
        sellingPricePaise: unitPrice,
        quantity,
      }),
    ],
  });
}

export function trackBeginCheckout(items = [], totalPaise = 0, couponCode) {
  return sendGaEvent('begin_checkout', {
    currency: 'INR',
    value: Number((totalPaise / 100).toFixed(2)),
    coupon: couponCode || undefined,
    items: items.map((item, idx) => toGaItem(item, idx)),
  });
}

export function trackPurchase(order) {
  const transactionId = String(order?.orderNumber || order?._id || '');
  if (!transactionId || typeof window === 'undefined') return false;

  try {
    const raw = window.sessionStorage.getItem(TRACKED_PURCHASES_KEY);
    const tracked = raw ? JSON.parse(raw) : [];
    if (tracked.includes(transactionId)) {
      return false;
    }

    const sent = sendGaEvent('purchase', {
      transaction_id: transactionId,
      currency: 'INR',
      value: Number(((order?.pricing?.grandTotalPaise || 0) / 100).toFixed(2)),
      tax: Number(((order?.pricing?.taxPaise || 0) / 100).toFixed(2)),
      shipping: Number(((order?.pricing?.shippingPaise || 0) / 100).toFixed(2)),
      coupon: order?.coupon?.code || undefined,
      items: (order?.items || []).map((item, idx) => toGaItem(item, idx)),
    });

    if (sent) {
      window.sessionStorage.setItem(
        TRACKED_PURCHASES_KEY,
        JSON.stringify([...tracked, transactionId].slice(-50))
      );
    }
    return sent;
  } catch {
    return false;
  }
}

export function trackRefund(orderNumber, refundPaise = 0) {
  if (!orderNumber) return false;
  return sendGaEvent('refund', {
    transaction_id: String(orderNumber),
    currency: 'INR',
    value: Number((refundPaise / 100).toFixed(2)),
  });
}
