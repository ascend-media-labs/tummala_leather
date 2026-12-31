const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SKIP_SYNC_PATHS = ['/login', '/logout', '/upload', '/export'];

export function resolveSyncTags(reqPath = '') {
  const path = String(reqPath).toLowerCase();
  if (path.includes('/products') || path.includes('/inventory')) {
    return ['Product', 'Storefront', 'Analytics'];
  }
  if (path.includes('/categories')) {
    return ['Category', 'Product', 'Storefront'];
  }
  if (path.includes('/banners')) {
    return ['Banner', 'Storefront'];
  }
  if (path.includes('/settings') || path.includes('/cms') || path.includes('/homepage')) {
    return ['Storefront', 'AdminSettings', 'Banner'];
  }
  if (path.includes('/coupons')) {
    return ['Coupon', 'Cart'];
  }
  if (path.includes('/size-charts')) {
    return ['SizeChart', 'Product'];
  }
  if (
    path.includes('/orders') ||
    path.includes('/shipments') ||
    path.includes('/returns') ||
    path.includes('/refunds')
  ) {
    return ['Order', 'Return', 'Analytics', 'Product'];
  }
  if (path.includes('/reviews')) {
    return ['Review', 'Product'];
  }
  if (path.includes('/shipping')) {
    return ['Storefront', 'Cart'];
  }
  return ['Storefront', 'Product', 'Category', 'Banner'];
}

export function realtimeAdminSyncMiddleware(req, res, next) {
  if (!MUTATION_METHODS.has(req.method)) return next();
  const path = String(req.path || '').toLowerCase();
  if (SKIP_SYNC_PATHS.some((skip) => path.includes(skip))) return next();

  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 400) {
      const io = req.app.get('io');
      if (io) {
        const tags = resolveSyncTags(req.originalUrl || req.path);
        io.emit('storefront:sync', {
          tags,
          path: req.originalUrl,
          updatedAt: Date.now(),
        });
      }
    }
  });

  return next();
}

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('join:admin', () => {
      socket.join('admin-room');
    });

    socket.on('join:order', (orderId) => {
      if (orderId) {
        socket.join(`order:${orderId}`);
      }
    });
  });
}
