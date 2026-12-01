-- ============================================================================
-- TechAiMart White-Label E-Commerce & CMS Database Schema (MySQL 8 / MariaDB)
-- Import directly in Hostinger phpMyAdmin or via mysql CLI.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Global Site Identity & Configuration
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_name` VARCHAR(80) NOT NULL DEFAULT 'TechAiMart',
  `logo_text` VARCHAR(60) NOT NULL DEFAULT 'TechAiMart',
  `tagline` VARCHAR(255) NOT NULL DEFAULT '',
  `logo_url` VARCHAR(512) NOT NULL DEFAULT '',
  `favicon_url` VARCHAR(512) NOT NULL DEFAULT '',
  `primary_color` VARCHAR(16) NOT NULL DEFAULT '#4338CA',
  `secondary_color` VARCHAR(16) NOT NULL DEFAULT '#0F172A',
  `support_email` VARCHAR(140) NOT NULL DEFAULT 'support@techaimart.com',
  `support_phone` VARCHAR(40) NOT NULL DEFAULT '+91-786-1056-786',
  `whatsapp_number` VARCHAR(40) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NOT NULL DEFAULT '26 Commerce Way, Colony ward art, India, OR',
  `currency_code` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `currency_symbol` VARCHAR(10) NOT NULL DEFAULT '₹',
  `free_shipping_threshold` DECIMAL(12, 2) NOT NULL DEFAULT 6000.00,
  `announcement_text` VARCHAR(255) NOT NULL DEFAULT '',
  `meta_title` VARCHAR(160) NOT NULL DEFAULT 'TechAiMart - Get Easily Product',
  `meta_description` VARCHAR(320) NOT NULL DEFAULT '',
  `extra_json` JSON NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. CMS Page Sections (Hero Banners, Promo Strip, About Us, Footer Text, etc.)
CREATE TABLE IF NOT EXISTS `page_sections` (
  `id` VARCHAR(64) NOT NULL,
  `section_key` VARCHAR(64) NOT NULL,
  `title` VARCHAR(200) NOT NULL DEFAULT '',
  `subtitle` VARCHAR(255) NOT NULL DEFAULT '',
  `description` TEXT NULL,
  `button_text` VARCHAR(80) NOT NULL DEFAULT '',
  `button_link` VARCHAR(255) NOT NULL DEFAULT '',
  `image_url` VARCHAR(512) NOT NULL DEFAULT '',
  `mobile_image_url` VARCHAR(512) NOT NULL DEFAULT '',
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_page_sections_key_order` (`section_key`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Media Library (Uploaded & Reusable Assets)
CREATE TABLE IF NOT EXISTS `media_library` (
  `id` VARCHAR(64) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_url` VARCHAR(512) NOT NULL,
  `storage_type` ENUM('local', 'cloud') NOT NULL DEFAULT 'local',
  `alt_text` VARCHAR(255) NOT NULL DEFAULT '',
  `file_size` INT UNSIGNED NOT NULL DEFAULT 0,
  `mime_type` VARCHAR(100) NOT NULL DEFAULT 'image/jpeg',
  `uploaded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_media_uploaded_at` (`uploaded_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Categories
CREATE TABLE IF NOT EXISTS `categories` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `icon_url` VARCHAR(512) NOT NULL DEFAULT '',
  `banner_url` VARCHAR(512) NOT NULL DEFAULT '',
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_categories_slug` (`slug`),
  KEY `idx_categories_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Products
CREATE TABLE IF NOT EXISTS `products` (
  `id` VARCHAR(64) NOT NULL,
  `category_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(220) NOT NULL,
  `short_description` VARCHAR(320) NOT NULL DEFAULT '',
  `full_description` TEXT NOT NULL,
  `price` DECIMAL(12, 2) NOT NULL,
  `discount_price` DECIMAL(12, 2) NULL DEFAULT NULL,
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `sku` VARCHAR(64) NOT NULL,
  `seller_name` VARCHAR(120) NOT NULL DEFAULT '',
  `main_image_url` VARCHAR(512) NOT NULL DEFAULT '',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_flash_deal` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `highlights_json` JSON NULL,
  `variants_json` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_products_slug` (`slug`),
  UNIQUE KEY `uniq_products_sku` (`sku`),
  KEY `idx_products_category` (`category_id`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Product Gallery Images
CREATE TABLE IF NOT EXISTS `product_images` (
  `id` VARCHAR(64) NOT NULL,
  `product_id` VARCHAR(64) NOT NULL,
  `image_url` VARCHAR(512) NOT NULL,
  `alt_text` VARCHAR(255) NOT NULL DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_product_images_product` (`product_id`, `sort_order`),
  CONSTRAINT `fk_product_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Navigation Links (Header & Footer Menus)
CREATE TABLE IF NOT EXISTS `navigation_links` (
  `id` VARCHAR(64) NOT NULL,
  `menu_location` ENUM('header', 'footer_col_1', 'footer_col_2') NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  `url` VARCHAR(255) NOT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_nav_location_order` (`menu_location`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Role-Based Users Table (Customers & Admins)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(140) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NOT NULL DEFAULT '',
  `city` VARCHAR(80) NOT NULL DEFAULT '',
  `postal_code` VARCHAR(20) NOT NULL DEFAULT '',
  `avatar_url` MEDIUMTEXT NULL,
  `wallet_balance` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `role` ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Admin API Key & Passcode Credentials
CREATE TABLE IF NOT EXISTS `admin_credentials` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `password_hash` VARCHAR(255) NULL,
  `api_key_hash` VARCHAR(128) NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Orders
CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL,
  `order_number` VARCHAR(32) NOT NULL,
  `customer_id` VARCHAR(64) NULL,
  `customer_name` VARCHAR(120) NOT NULL,
  `customer_email` VARCHAR(140) NOT NULL DEFAULT '',
  `customer_phone` VARCHAR(40) NOT NULL,
  `shipping_address` VARCHAR(255) NOT NULL,
  `city` VARCHAR(80) NOT NULL DEFAULT '',
  `postal_code` VARCHAR(20) NOT NULL DEFAULT '',
  `source` ENUM('web', 'android') NOT NULL DEFAULT 'web',
  `subtotal_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `shipping_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12, 2) NOT NULL,
  `payment_method` VARCHAR(64) NOT NULL DEFAULT 'Cash on Delivery',
  `payment_status` ENUM('pending', 'paid', 'refunded') NOT NULL DEFAULT 'pending',
  `order_status` ENUM('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `notes` VARCHAR(400) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_orders_number` (`order_number`),
  KEY `idx_orders_customer` (`customer_id`),
  KEY `idx_orders_status` (`order_status`),
  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Order Line Items
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` VARCHAR(64) NOT NULL,
  `product_id` VARCHAR(64) NULL,
  `sku` VARCHAR(64) NOT NULL DEFAULT '',
  `product_name` VARCHAR(200) NOT NULL,
  `seller_name` VARCHAR(120) NOT NULL DEFAULT '',
  `quantity` INT NOT NULL,
  `unit_price` DECIMAL(12, 2) NOT NULL,
  `selected_options_json` JSON NULL,
  `image_url` VARCHAR(512) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Product Reviews
CREATE TABLE IF NOT EXISTS `product_reviews` (
  `id` VARCHAR(64) NOT NULL,
  `product_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NULL,
  `author_name` VARCHAR(80) NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `comment` TEXT NOT NULL,
  `verified_purchase` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_product` (`product_id`),
  CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Refund Requests
CREATE TABLE IF NOT EXISTS `refund_requests` (
  `id` VARCHAR(64) NOT NULL,
  `refund_number` VARCHAR(32) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `order_id` VARCHAR(64) NOT NULL,
  `order_number` VARCHAR(32) NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `reason` TEXT NOT NULL,
  `destination` VARCHAR(64) NOT NULL,
  `status` ENUM('Requested', 'Approved', 'Completed', 'Rejected') NOT NULL DEFAULT 'Requested',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_refunds_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Wallet Transactions
CREATE TABLE IF NOT EXISTS `wallet_transactions` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `type` ENUM('credit', 'debit') NOT NULL,
  `amount` DECIMAL(12, 2) NOT NULL,
  `description` VARCHAR(255) NOT NULL,
  `reference` VARCHAR(64) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wallet_tx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Contact Messages
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` VARCHAR(64) NOT NULL,
  `ticket_number` VARCHAR(32) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(140) NOT NULL,
  `subject` VARCHAR(140) NOT NULL,
  `order_number` VARCHAR(40) NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Logged-In Customer Favorites (Wishlist)
CREATE TABLE IF NOT EXISTS `user_favorites` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` VARCHAR(64) NOT NULL,
  `product_id` VARCHAR(64) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_favorite` (`user_id`, `product_id`),
  KEY `idx_user_favorites_user` (`user_id`),
  CONSTRAINT `fk_user_favorites_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_user_favorites_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
