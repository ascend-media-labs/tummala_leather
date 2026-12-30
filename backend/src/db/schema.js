const TABLE_DEFINITIONS = [
  `CREATE TABLE IF NOT EXISTS showroom_images (
    id CHAR(64) PRIMARY KEY,
    mime_type VARCHAR(20) NOT NULL,
    image_bytes MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(24) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL UNIQUE,
    role VARCHAR(32) NOT NULL DEFAULT 'customer',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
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
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    INDEX idx_addresses_user (user_id, is_default)
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(24) PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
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
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(24) PRIMARY KEY,
    slug VARCHAR(200) NOT NULL UNIQUE,
    category_id VARCHAR(24) NULL,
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
    status VARCHAR(40) NOT NULL DEFAULT 'pending',
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    id VARCHAR(24) PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(24) PRIMARY KEY,
    product_id VARCHAR(24) NOT NULL,
    user_id VARCHAR(24) NOT NULL,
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
    data JSON NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS privacy_requests (
    id VARCHAR(24) PRIMARY KEY,
    user_id VARCHAR(24) NULL,
    email VARCHAR(255) NOT NULL,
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
];

export async function initMySqlSchema(pool) {
  for (const ddl of TABLE_DEFINITIONS) {
    await pool.query(ddl);
  }
}
