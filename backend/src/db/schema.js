const TABLE_DEFINITIONS = [
  `CREATE TABLE IF NOT EXISTS showroom_images (
    id CHAR(64) PRIMARY KEY,
    mime_type VARCHAR(20) NOT NULL,
    image_bytes MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(24) PRIMARY KEY,
    name VARCHAR(160) NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL UNIQUE,
    role VARCHAR(32) NOT NULL DEFAULT 'customer',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    is_verified TINYINT(1) NOT NULL DEFAULT 0,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_users_role (role),
    INDEX idx_users_active (is_active)
  )`,
  `CREATE TABLE IF NOT EXISTS refresh_sessions (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NOT NULL,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    revoked_at DATETIME(3) NULL,
    expires_at DATETIME(3) NOT NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_refresh_user (user_id),
    INDEX idx_refresh_expires (expires_at)
  )`,
  `CREATE TABLE IF NOT EXISTS addresses (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NOT NULL,
    full_name VARCHAR(160) NULL,
    phone VARCHAR(32) NULL,
    city VARCHAR(120) NULL,
    state VARCHAR(120) NULL,
    pincode VARCHAR(20) NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_addresses_user (user_id, is_default)
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(24) PRIMARY KEY,
    name VARCHAR(160) NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    description TEXT NULL,
    image_url VARCHAR(500) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_categories_active (is_active, sort_order)
  )`,
  `CREATE TABLE IF NOT EXISTS size_charts (
    id VARCHAR(24) PRIMARY KEY,
    name VARCHAR(160) NOT NULL UNIQUE,
    unit VARCHAR(32) NULL,
    columns_list VARCHAR(500) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(24) PRIMARY KEY,
    name VARCHAR(255) NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    category_id VARCHAR(24) NULL,
    leather_material VARCHAR(160) NULL,
    description TEXT NULL,
    primary_sku VARCHAR(80) NULL,
    selling_price_paise INT NULL,
    regular_price_paise INT NULL,
    total_stock INT NULL,
    primary_image_url VARCHAR(500) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    is_featured TINYINT(1) NOT NULL DEFAULT 0,
    is_bestseller TINYINT(1) NOT NULL DEFAULT 0,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_products_status (status),
    INDEX idx_products_category (category_id),
    INDEX idx_products_featured (is_featured),
    INDEX idx_products_bestseller (is_bestseller)
  )`,
  `CREATE TABLE IF NOT EXISTS inventory_movements (
    id VARCHAR(24) PRIMARY KEY,
    product_id VARCHAR(24) NOT NULL,
    variant_sku VARCHAR(80) NOT NULL,
    delta INT NULL,
    previous_stock INT NULL,
    new_stock INT NULL,
    reason VARCHAR(255) NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_inv_prod_sku (product_id, variant_sku, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS stock_reservations (
    id VARCHAR(24) PRIMARY KEY,
    order_id VARCHAR(24) NULL,
    product_id VARCHAR(24) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    expires_at DATETIME(3) NOT NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_resv_status_exp (status, expires_at),
    INDEX idx_resv_order (order_id)
  )`,
  `CREATE TABLE IF NOT EXISTS carts (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NULL UNIQUE,
    guest_session_id VARCHAR(120) NULL UNIQUE,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS wishlists (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NOT NULL UNIQUE,
    user_name VARCHAR(160) NULL,
    user_email VARCHAR(255) NULL,
    item_count INT NOT NULL DEFAULT 0,
    product_skus TEXT NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(24) PRIMARY KEY,
    order_number VARCHAR(64) NOT NULL UNIQUE,
    user_id VARCHAR(24) NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'pending_payment',
    payment_status VARCHAR(40) NOT NULL DEFAULT 'created',
    total_paise INT NULL,
    subtotal_paise INT NULL,
    discount_paise INT NULL,
    shipping_paise INT NULL,
    customer_name VARCHAR(160) NULL,
    customer_email VARCHAR(255) NULL,
    customer_phone VARCHAR(32) NULL,
    idempotency_key VARCHAR(120) NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_orders_user (user_id, created_at),
    INDEX idx_orders_status (status),
    UNIQUE INDEX idx_orders_idem (user_id, idempotency_key)
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(24) PRIMARY KEY,
    order_id VARCHAR(24) NOT NULL,
    razorpay_order_id VARCHAR(120) NULL,
    razorpay_payment_id VARCHAR(120) NULL UNIQUE,
    amount_paise INT NULL,
    currency VARCHAR(16) NULL,
    method VARCHAR(64) NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'created',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_payments_order (order_id),
    INDEX idx_payments_rzp_order (razorpay_order_id)
  )`,
  `CREATE TABLE IF NOT EXISTS shipments (
    id VARCHAR(24) PRIMARY KEY,
    order_id VARCHAR(24) NOT NULL UNIQUE,
    awb_code VARCHAR(120) NULL UNIQUE,
    courier_name VARCHAR(120) NULL,
    tracking_url VARCHAR(500) NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'pending',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    id VARCHAR(24) PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    discount_type VARCHAR(32) NULL,
    discount_value INT NULL,
    min_order_paise INT NULL,
    usage_limit INT NULL,
    used_count INT NOT NULL DEFAULT 0,
    valid_from DATETIME(3) NULL,
    valid_until DATETIME(3) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(24) PRIMARY KEY,
    product_id VARCHAR(24) NOT NULL,
    user_id VARCHAR(24) NOT NULL,
    rating TINYINT NULL,
    title VARCHAR(255) NULL,
    comment TEXT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE INDEX idx_reviews_prod_user (product_id, user_id),
    INDEX idx_reviews_status (status)
  )`,
  `CREATE TABLE IF NOT EXISTS return_requests (
    id VARCHAR(24) PRIMARY KEY,
    return_number VARCHAR(64) NOT NULL UNIQUE,
    order_id VARCHAR(24) NOT NULL,
    user_id VARCHAR(24) NOT NULL,
    reason VARCHAR(255) NULL,
    refund_amount_paise INT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'requested',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_returns_user (user_id),
    INDEX idx_returns_order (order_id)
  )`,
  `CREATE TABLE IF NOT EXISTS refunds (
    id VARCHAR(24) PRIMARY KEY,
    order_id VARCHAR(24) NOT NULL,
    payment_id VARCHAR(24) NOT NULL,
    razorpay_refund_id VARCHAR(120) NULL UNIQUE,
    amount_paise INT NULL,
    reason VARCHAR(255) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_refunds_order (order_id)
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NULL,
    audience VARCHAR(32) NOT NULL DEFAULT 'customer',
    title VARCHAR(255) NULL,
    message TEXT NULL,
    type VARCHAR(64) NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_notif_user_read (user_id, is_read, created_at),
    INDEX idx_notif_aud (audience, is_read, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS banners (
    id VARCHAR(24) PRIMARY KEY,
    placement VARCHAR(40) NOT NULL DEFAULT 'hero',
    title VARCHAR(255) NULL,
    subtitle VARCHAR(500) NULL,
    image_url VARCHAR(500) NULL,
    link_url VARCHAR(500) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_banners_place (placement, is_active)
  )`,
  `CREATE TABLE IF NOT EXISTS site_settings (
    id VARCHAR(24) PRIMARY KEY,
    setting_key VARCHAR(64) NOT NULL UNIQUE,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id VARCHAR(24) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    source VARCHAR(64) NULL,
    is_subscribed TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS privacy_requests (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NULL,
    email VARCHAR(255) NOT NULL,
    request_type VARCHAR(64) NULL,
    notes TEXT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_privacy_user (user_id),
    INDEX idx_privacy_status (status)
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(24) PRIMARY KEY,
    entity_type VARCHAR(80) NOT NULL,
    entity_id VARCHAR(80) NOT NULL,
    action VARCHAR(120) NULL,
    actor_email VARCHAR(255) NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_audit_entity (entity_type, entity_id, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS webhook_events (
    id VARCHAR(24) PRIMARY KEY,
    provider VARCHAR(40) NOT NULL,
    event_id VARCHAR(160) NOT NULL,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE INDEX idx_webhook_provider_event (provider, event_id)
  )`,
  `CREATE TABLE IF NOT EXISTS delivery_charges (
    id VARCHAR(24) PRIMARY KEY,
    state_name VARCHAR(120) NOT NULL UNIQUE,
    charge_mode VARCHAR(24) NOT NULL DEFAULT 'flat',
    charge_paise INT NOT NULL DEFAULT 9900,
    base_weight_grams INT NOT NULL DEFAULT 500,
    extra_per_kg_paise INT NOT NULL DEFAULT 0,
    free_above_paise INT NULL,
    estimated_days_min INT NOT NULL DEFAULT 3,
    estimated_days_max INT NOT NULL DEFAULT 6,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
];

const RELATIONAL_COLUMNS = {
  users: [
    ['name', 'VARCHAR(160) NULL'],
    ['is_verified', 'TINYINT(1) NOT NULL DEFAULT 0'],
  ],
  categories: [
    ['name', 'VARCHAR(160) NULL'],
    ['description', 'TEXT NULL'],
    ['image_url', 'VARCHAR(500) NULL'],
  ],
  size_charts: [
    ['unit', 'VARCHAR(32) NULL'],
    ['columns_list', 'VARCHAR(500) NULL'],
  ],
  products: [
    ['name', 'VARCHAR(255) NULL'],
    ['leather_material', 'VARCHAR(160) NULL'],
    ['description', 'TEXT NULL'],
    ['primary_sku', 'VARCHAR(80) NULL'],
    ['selling_price_paise', 'INT NULL'],
    ['regular_price_paise', 'INT NULL'],
    ['total_stock', 'INT NULL'],
    ['primary_image_url', 'VARCHAR(500) NULL'],
  ],
  orders: [
    ['total_paise', 'INT NULL'],
    ['subtotal_paise', 'INT NULL'],
    ['discount_paise', 'INT NULL'],
    ['shipping_paise', 'INT NULL'],
    ['customer_name', 'VARCHAR(160) NULL'],
    ['customer_email', 'VARCHAR(255) NULL'],
    ['customer_phone', 'VARCHAR(32) NULL'],
  ],
  coupons: [
    ['description', 'VARCHAR(255) NULL'],
    ['discount_type', 'VARCHAR(32) NULL'],
    ['discount_value', 'INT NULL'],
    ['min_order_paise', 'INT NULL'],
    ['usage_limit', 'INT NULL'],
    ['used_count', 'INT NOT NULL DEFAULT 0'],
    ['valid_from', 'DATETIME(3) NULL'],
    ['valid_until', 'DATETIME(3) NULL'],
  ],
  reviews: [
    ['rating', 'TINYINT NULL'],
    ['title', 'VARCHAR(255) NULL'],
    ['comment', 'TEXT NULL'],
  ],
  banners: [
    ['title', 'VARCHAR(255) NULL'],
    ['subtitle', 'VARCHAR(500) NULL'],
    ['image_url', 'VARCHAR(500) NULL'],
    ['link_url', 'VARCHAR(500) NULL'],
    ['sort_order', 'INT NOT NULL DEFAULT 0'],
  ],
  return_requests: [
    ['reason', 'VARCHAR(255) NULL'],
    ['refund_amount_paise', 'INT NULL'],
  ],
  refunds: [
    ['amount_paise', 'INT NULL'],
    ['reason', 'VARCHAR(255) NULL'],
  ],
  payments: [
    ['amount_paise', 'INT NULL'],
    ['currency', 'VARCHAR(16) NULL'],
    ['method', 'VARCHAR(64) NULL'],
  ],
  shipments: [
    ['courier_name', 'VARCHAR(120) NULL'],
    ['tracking_url', 'VARCHAR(500) NULL'],
  ],
  addresses: [
    ['full_name', 'VARCHAR(160) NULL'],
    ['phone', 'VARCHAR(32) NULL'],
    ['city', 'VARCHAR(120) NULL'],
    ['state', 'VARCHAR(120) NULL'],
    ['pincode', 'VARCHAR(20) NULL'],
  ],
  newsletter_subscribers: [
    ['source', 'VARCHAR(64) NULL'],
    ['is_subscribed', 'TINYINT(1) NOT NULL DEFAULT 1'],
  ],
  privacy_requests: [
    ['request_type', 'VARCHAR(64) NULL'],
    ['notes', 'TEXT NULL'],
  ],
  audit_logs: [
    ['action', 'VARCHAR(120) NULL'],
    ['actor_email', 'VARCHAR(255) NULL'],
  ],
  notifications: [
    ['title', 'VARCHAR(255) NULL'],
    ['message', 'TEXT NULL'],
    ['type', 'VARCHAR(64) NULL'],
  ],
  inventory_movements: [
    ['delta', 'INT NULL'],
    ['previous_stock', 'INT NULL'],
    ['new_stock', 'INT NULL'],
    ['reason', 'VARCHAR(255) NULL'],
  ],
  wishlists: [
    ['user_name', 'VARCHAR(160) NULL'],
    ['user_email', 'VARCHAR(255) NULL'],
    ['item_count', 'INT NOT NULL DEFAULT 0'],
    ['product_skus', 'TEXT NULL'],
  ],
  delivery_charges: [
    ['charge_mode', "VARCHAR(24) NOT NULL DEFAULT 'flat'"],
    ['base_weight_grams', 'INT NOT NULL DEFAULT 500'],
    ['extra_per_kg_paise', 'INT NOT NULL DEFAULT 0'],
  ],
};

export async function initMySqlSchema(pool) {
  for (const ddl of TABLE_DEFINITIONS) {
    await pool.query(ddl);
  }

  // Ensure existing tables on live MySQL get the relational columns
  for (const [table, cols] of Object.entries(RELATIONAL_COLUMNS)) {
    const [existing] = await pool.query(`SHOW COLUMNS FROM \`${table}\``);
    const existingNames = new Set(existing.map((c) => c.Field));
    for (const [colName, colDef] of cols) {
      if (!existingNames.has(colName)) {
        await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${colName}\` ${colDef}`);
      }
    }
  }

  // Backfill relational columns for existing rows so phpMyAdmin / SQL queries show structured fields
  await pool.query(
    `UPDATE \`categories\` SET
      name = COALESCE(name, JSON_UNQUOTE(JSON_EXTRACT(data, '$.name'))),
      description = COALESCE(description, JSON_UNQUOTE(JSON_EXTRACT(data, '$.description'))),
      image_url = COALESCE(image_url, JSON_UNQUOTE(JSON_EXTRACT(data, '$.image.url')), JSON_UNQUOTE(JSON_EXTRACT(data, '$.imageUrl')))
     WHERE name IS NULL`
  );
  await pool.query(
    `UPDATE \`products\` SET
      name = COALESCE(name, JSON_UNQUOTE(JSON_EXTRACT(data, '$.name'))),
      leather_material = COALESCE(leather_material, JSON_UNQUOTE(JSON_EXTRACT(data, '$.leatherMaterial'))),
      description = COALESCE(description, JSON_UNQUOTE(JSON_EXTRACT(data, '$.description'))),
      primary_sku = COALESCE(primary_sku, JSON_UNQUOTE(JSON_EXTRACT(data, '$.variants[0].sku'))),
      selling_price_paise = COALESCE(selling_price_paise, CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.variants[0].sellingPricePaise')) AS SIGNED)),
      regular_price_paise = COALESCE(regular_price_paise, CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.variants[0].regularPricePaise')) AS SIGNED)),
      total_stock = COALESCE(total_stock, CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.variants[0].stock')) AS SIGNED)),
      primary_image_url = COALESCE(primary_image_url, JSON_UNQUOTE(JSON_EXTRACT(data, '$.images[0].url')))
     WHERE name IS NULL`
  );
  await pool.query(
    `UPDATE \`coupons\` SET
      description = COALESCE(description, JSON_UNQUOTE(JSON_EXTRACT(data, '$.description'))),
      discount_type = COALESCE(discount_type, JSON_UNQUOTE(JSON_EXTRACT(data, '$.discountType'))),
      discount_value = COALESCE(discount_value, CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.discountValue')) AS SIGNED)),
      min_order_paise = COALESCE(min_order_paise, CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.minOrderPaise')) AS SIGNED)),
      used_count = COALESCE(NULLIF(used_count, 0), CAST(JSON_UNQUOTE(JSON_EXTRACT(data, '$.usedCount')) AS SIGNED), 0)
     WHERE discount_type IS NULL`
  );
  await pool.query(
    `UPDATE \`users\` SET
      name = COALESCE(name, JSON_UNQUOTE(JSON_EXTRACT(data, '$.name')))
     WHERE name IS NULL`
  );
  await pool.query(
    `UPDATE \`wishlists\` w
     LEFT JOIN \`users\` u ON u.id = w.user_id
     SET
       w.user_name = COALESCE(w.user_name, u.name, JSON_UNQUOTE(JSON_EXTRACT(u.data, '$.name'))),
       w.user_email = COALESCE(w.user_email, u.email, JSON_UNQUOTE(JSON_EXTRACT(u.data, '$.email'))),
       w.item_count = COALESCE(JSON_LENGTH(JSON_EXTRACT(w.data, '$.items')), 0)
     WHERE w.user_name IS NULL OR w.item_count = 0`
  );

  // Normalize legacy random order numbers (e.g. TG-20261231-B9F4) to TG-ORD-001 series
  const [allOrders] = await pool.query(
    `SELECT id, order_number FROM \`orders\` ORDER BY created_at ASC`
  );
  let maxOrdSeq = 0;
  for (const o of allOrders) {
    const m = String(o.order_number || '').match(/^TG-ORD-(\d+)$/i);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (n > maxOrdSeq) maxOrdSeq = n;
    }
  }
  for (const o of allOrders) {
    if (!/^TG-ORD-\d+$/i.test(String(o.order_number || ''))) {
      maxOrdSeq += 1;
      const nextNum = `TG-ORD-${String(maxOrdSeq).padStart(3, '0')}`;
      await pool.query(
        `UPDATE \`orders\` SET order_number = ?, data = JSON_SET(data, '$.orderNumber', ?) WHERE id = ?`,
        [nextNum, nextNum, o.id]
      );
    }
  }

  // Normalize legacy random return numbers (e.g. RET-1A2B3C) to TG-RET-001 series
  const [allReturns] = await pool.query(
    `SELECT id, return_number FROM \`return_requests\` ORDER BY created_at ASC`
  );
  let maxRetSeq = 0;
  for (const r of allReturns) {
    const m = String(r.return_number || '').match(/^TG-RET-(\d+)$/i);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (n > maxRetSeq) maxRetSeq = n;
    }
  }
  for (const r of allReturns) {
    if (!/^TG-RET-\d+$/i.test(String(r.return_number || ''))) {
      maxRetSeq += 1;
      const nextRet = `TG-RET-${String(maxRetSeq).padStart(3, '0')}`;
      await pool.query(
        `UPDATE \`return_requests\` SET return_number = ?, data = JSON_SET(data, '$.returnNumber', ?) WHERE id = ?`,
        [nextRet, nextRet, r.id]
      );
    }
  }
}
