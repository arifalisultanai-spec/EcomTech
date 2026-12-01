-- ============================================================================
-- TechAiMart Demo Data Seed Script (MySQL 8 / MariaDB)
-- Import this file in Hostinger phpMyAdmin AFTER importing schema.sql.
-- Safe to re-import: uses INSERT IGNORE and duplicate guards.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Global Site Settings (inserts default row only if table is empty)
INSERT INTO `site_settings` (
  `id`, `site_name`, `logo_text`, `tagline`, `logo_url`, `favicon_url`,
  `primary_color`, `secondary_color`, `support_email`, `support_phone`,
  `whatsapp_number`, `address`, `currency_code`, `currency_symbol`,
  `free_shipping_threshold`, `announcement_text`, `meta_title`,
  `meta_description`, `extra_json`
)
SELECT
  1,
  'TechAiMart',
  'TechAiMart',
  'Everyday essentials across electronics, home kitchen, wardrobe, pharmacy, and pantry.',
  '',
  '',
  '#4338CA',
  '#0F172A',
  'support@techaimart.com',
  '+91-786-1056-786',
  '+91-786-1056-786',
  '26 Commerce Way, Colony ward art, India, OR',
  'INR',
  '₹',
  6000.00,
  'Complimentary express shipping on orders over ₹6,000 · Web storefront & native Android REST API ready',
  'TechAiMart - Get Easily Product',
  'TechAiMart - Get Easily Product. Multi-purpose e-commerce storefront, shared REST API backend, and structured admin panel for web and native Android apps.',
  '{"contactSectionTitle":"Customer Support","contactSectionSubtitle":"Direct channels for order assistance, warranty claims, and general inquiries.","contactEmailLabel":"Email Support","contactEmailNote":"Typical reply within 1 business day.","contactPhoneLabel":"Phone Line","contactPhoneNote":"Speak directly with an order specialist.","contactAddressLabel":"Headquarters & Returns","contactHoursLabel":"Support Hours","contactHoursValue":"Mon – Fri · 9:00 AM – 6:00 PM IST","contactHoursNote":"Saturday inquiries answered first thing Monday.","contactTrackPrompt":"Checking a shipment status?","saleSectionTitle":"Sale UPTO 50% OFF","saleSectionSubtitle":"Limited-time markdowns up to 50% off on 8 selected items across the store.","latestSectionTitle":"Latest Collection","latestSectionSubtitle":"Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.","latestProductIds":["prod-12","prod-11","prod-10","prod-9","prod-8","prod-7","prod-6","prod-5","prod-4","prod-3","prod-2","prod-1"],"spotlights":[{"id":"spot-1","name":"Sonora Acoustics","vertical":"Electronics & Audio","summary":"Studio-tuned wireless headphones and wearables engineered with replaceable cushions and 40-hour battery life.","productCountLabel":"Audio & Tech Seller","imageUrl":"/src/assets/images/prod_headphones_1795504131254.jpg"},{"id":"spot-2","name":"Crema & Hearth","vertical":"Home & Kitchen","summary":"Compact stainless espresso hardware and stoneware crafted for residential kitchens.","productCountLabel":"Appliances & Home Seller","imageUrl":"/src/assets/images/prod_espresso_maker_1795504132165.jpg"},{"id":"spot-3","name":"Aetherial Apothecary","vertical":"Pharmacy & Wellness","summary":"Third-party tested botanical drops, daily vitamins, and amber-glass skincare essentials.","productCountLabel":"Wellness & Care Seller","imageUrl":"/src/assets/images/prod_vitamin_serum_1795504132602.jpg"}]}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `site_settings` LIMIT 1);

-- 2. CMS Page Sections (Hero Banners, Promo Strip, Section Headings, About Us, Footer Text)
INSERT IGNORE INTO `page_sections` (
  `id`, `section_key`, `title`, `subtitle`, `description`, `button_text`,
  `button_link`, `image_url`, `mobile_image_url`, `display_order`, `is_active`
) VALUES
(
  'sec-hero-1',
  'hero_banner',
  'Precision hardware for quiet, focused spaces.',
  'New Workspace & Audio Collection',
  'Curated wireless audio, anodized wearables, and countertop appliances shipped directly from verified brands.',
  'Shop Electronics',
  '/catalog/electronics',
  '/src/assets/images/hero_modern_living_1795504130355.jpg',
  '/src/assets/images/hero_modern_living_1795504130355.jpg',
  1,
  1
),
(
  'sec-hero-2',
  'hero_banner',
  'Fresh provisions and restorative wellness staples.',
  'Daily Pantry & Apothecary',
  'Small-batch ceremonial matcha, cold-pressed oils, and pharmacist-formulated daily supplements.',
  'Explore Pantry & Wellness',
  '/catalog/grocery-pantry',
  '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
  '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
  2,
  1
),
(
  'sec-promo-strip',
  'promo_strip',
  'Complimentary express shipping on orders over ₹6,000 · Web storefront & native Android REST API ready',
  'Store Announcement',
  'Top announcement banner displayed across all storefront pages.',
  'Shop Deals',
  '/catalog/deals',
  '',
  '',
  1,
  1
),
(
  'sec-sale-header',
  'sale_section',
  'Sale UPTO 50% OFF',
  'Limited-time markdowns up to 50% off on 8 selected items across the store.',
  'Homepage flash deals showcase heading.',
  'View all sale items',
  '/catalog/deals',
  '',
  '',
  1,
  1
),
(
  'sec-latest-header',
  'latest_section',
  'Latest Collection',
  'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.',
  'Homepage latest collection showcase heading.',
  'Browse all products',
  '/catalog',
  '',
  '',
  1,
  1
),
(
  'sec-about-us',
  'about_us',
  'Curated everyday essentials built to last.',
  'About TechAiMart',
  'Every item in our catalog is vetted for material quality, transparent pricing, and fast fulfillment across India.',
  'Contact Our Team',
  '/contact',
  '/src/assets/images/hero_modern_living_1795504130355.jpg',
  '',
  1,
  0
),
(
  'sec-footer-text',
  'footer_text',
  '© 2024 Easily buy sites. All Rights Reserved. | Designed & Developed By TechAiMart',
  'TechAiMart',
  'Bottom copyright bar and partner link.',
  'TechAiMart',
  'https://techaimart.com',
  '',
  '',
  1,
  1
);

-- 3. Demo Media Library Assets
INSERT IGNORE INTO `media_library` (
  `id`, `file_name`, `file_url`, `storage_type`, `alt_text`, `file_size`, `mime_type`
) VALUES
('med-hero-1', 'hero_modern_living_1795504130355.jpg', '/src/assets/images/hero_modern_living_1795504130355.jpg', 'local', 'Modern workspace and audio collection hero banner', 184320, 'image/jpeg'),
('med-hero-2', 'hero_artisan_grocery_1795504131168.jpg', '/src/assets/images/hero_artisan_grocery_1795504131168.jpg', 'local', 'Artisan pantry and wellness hero banner', 176400, 'image/jpeg'),
('med-prod-1', 'prod_headphones_1795504131254.jpg', '/src/assets/images/prod_headphones_1795504131254.jpg', 'local', 'Studio ANC wireless headphones', 98400, 'image/jpeg'),
('med-prod-2', 'prod_espresso_maker_1795504132165.jpg', '/src/assets/images/prod_espresso_maker_1795504132165.jpg', 'local', 'Barista Pro compact espresso machine', 112000, 'image/jpeg'),
('med-prod-3', 'prod_cotton_jacket_1795504132077.jpg', '/src/assets/images/prod_cotton_jacket_1795504132077.jpg', 'local', 'Heavyweight organic cotton overshirt', 105200, 'image/jpeg'),
('med-prod-4', 'prod_vitamin_serum_1795504132602.jpg', '/src/assets/images/prod_vitamin_serum_1795504132602.jpg', 'local', 'Botanical vitamin C serum', 91200, 'image/jpeg'),
('med-prod-5', 'prod_matcha_set_1795504132558.jpg', '/src/assets/images/prod_matcha_set_1795504132558.jpg', 'local', 'Ceremonial Uji matcha and ceramic bowl set', 109400, 'image/jpeg'),
('med-prod-6', 'prod_smart_watch_1795504133818.jpg', '/src/assets/images/prod_smart_watch_1795504133818.jpg', 'local', 'Anodized titanium smartwatch', 101800, 'image/jpeg');

-- 4. Header & Footer Navigation Links
INSERT IGNORE INTO `navigation_links` (
  `id`, `menu_location`, `label`, `url`, `display_order`, `is_active`
) VALUES
('nav-h-1', 'header', 'Home', '/', 1, 1),
('nav-h-2', 'header', 'Deals', '/catalog/deals', 2, 1),
('nav-h-3', 'header', 'Track Order', '/track-order', 3, 1),
('nav-h-4', 'header', 'Contact Us', '/contact', 4, 1),
('nav-f1-1', 'footer_col_1', 'All Products', '/catalog', 1, 1),
('nav-f1-2', 'footer_col_1', 'All Categories', '/categories', 2, 1),
('nav-f1-3', 'footer_col_1', 'Flash Deals', '/catalog/deals', 3, 1),
('nav-f1-4', 'footer_col_1', 'Track an Order', '/track-order', 4, 1),
('nav-f1-5', 'footer_col_1', 'Contact Us', '/contact', 5, 1),
('nav-f2-1', 'footer_col_2', 'Admin Console (/admin)', '/admin', 1, 1),
('nav-f2-2', 'footer_col_2', 'REST API Health (/api/health)', '/api/health', 2, 1),
('nav-f2-3', 'footer_col_2', 'Store Config JSON', '/api/config', 3, 1);

-- 5. Demo Categories
INSERT IGNORE INTO `categories` (
  `id`, `name`, `slug`, `icon_url`, `banner_url`, `description`, `display_order`, `is_active`
) VALUES
('cat-electronics', 'Electronics', 'electronics', '/src/assets/images/prod_headphones_1795504131254.jpg', '/src/assets/images/prod_headphones_1795504131254.jpg', 'Wireless audio, smartwatches, and everyday desk gear.', 1, 1),
('cat-home', 'Home & Kitchen', 'home-kitchen', '/src/assets/images/prod_espresso_maker_1795504132165.jpg', '/src/assets/images/prod_espresso_maker_1795504132165.jpg', 'Countertop espresso makers, brewing tools, and living accents.', 2, 1),
('cat-fashion', 'Apparel', 'apparel', '/src/assets/images/prod_cotton_jacket_1795504132077.jpg', '/src/assets/images/prod_cotton_jacket_1795504132077.jpg', 'Heavyweight organic cotton outerwear and everyday wardrobe layers.', 3, 1),
('cat-pharmacy', 'Pharmacy & Wellness', 'pharmacy-wellness', '/src/assets/images/prod_vitamin_serum_1795504132602.jpg', '/src/assets/images/prod_vitamin_serum_1795504132602.jpg', 'Daily supplements, restorative botanical drops, and personal care.', 4, 1),
('cat-grocery', 'Grocery & Pantry', 'grocery-pantry', '/src/assets/images/prod_matcha_set_1795504132558.jpg', '/src/assets/images/prod_matcha_set_1795504132558.jpg', 'Ceremonial matcha, single-origin coffee, and artisan pantry staples.', 5, 1);

-- 6. Demo Products
INSERT IGNORE INTO `products` (
  `id`, `category_id`, `name`, `slug`, `short_description`, `full_description`,
  `price`, `discount_price`, `stock_quantity`, `sku`, `seller_name`, `main_image_url`,
  `is_featured`, `is_flash_deal`, `is_active`, `highlights_json`, `variants_json`
) VALUES
(
  'prod-1',
  'cat-electronics',
  'Sonora Studio ANC Wireless Headphones',
  'sonora-studio-anc-wireless-headphones',
  'Closed-back over-ear wireless headphones with hybrid active noise cancellation, 45-hour battery life, and memory-foam acoustic earcups.',
  'Closed-back over-ear wireless headphones with hybrid active noise cancellation, 45-hour battery life, and memory-foam acoustic earcups.',
  31998.00,
  15999.00,
  28,
  'SN-AUD-101',
  'Sonora Acoustics',
  '/src/assets/images/prod_headphones_1795504131254.jpg',
  1,
  1,
  1,
  '["45-hour USB-C fast-charge battery","Dual-device Bluetooth 5.3 pairing","Detachable braided 3.5mm studio cable included"]',
  '[{"name":"Finish","options":["Matte Charcoal","Warm Stone"]}]'
),
(
  'prod-2',
  'cat-home',
  'Crema Uno Brushed Steel Espresso Machine',
  'crema-uno-brushed-steel-espresso-machine',
  'Compact 15-bar residential espresso brewer featuring a commercial 58mm walnut portafilter, PID temperature stability, and articulated steam wand.',
  'Compact 15-bar residential espresso brewer featuring a commercial 58mm walnut portafilter, PID temperature stability, and articulated steam wand.',
  75998.00,
  37999.00,
  11,
  'CH-ESP-204',
  'Crema & Hearth',
  '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
  1,
  1,
  1,
  '["9-bar calibrated extraction pressure gauge","Removable 1.8L water reservoir","Includes single & double stainless filter baskets"]',
  '[{"name":"Voltage","options":["120V North America","230V EU/UK"]}]'
),
(
  'prod-3',
  'cat-fashion',
  'Urban Craft Heavyweight Organic Overshirt',
  'urban-craft-heavyweight-organic-overshirt',
  'Structured 11oz brushed organic cotton twill overshirt tailored with twin chest utility pockets and corozo nut buttons.',
  'Structured 11oz brushed organic cotton twill overshirt tailored with twin chest utility pockets and corozo nut buttons.',
  8299.00,
  NULL,
  34,
  'UC-APP-309',
  'Urban Craft Studio',
  '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
  1,
  0,
  1,
  '["100% GOTS-certified organic cotton twill","Pre-washed for zero shrinkage","Reinforced felled seams"]',
  '[{"name":"Size","options":["S","M","L","XL"]},{"name":"Color","options":["Slate Indigo","Sandstone"]}]'
),
(
  'prod-4',
  'cat-pharmacy',
  'Aetherial Calm & Restore Botanical Kit',
  'aetherial-calm-restore-botanical-kit',
  'Pharmacist-formulated daily magnesium & adaptogen capsule jar paired with fast-absorbing chamomile evening dropper tincture.',
  'Pharmacist-formulated daily magnesium & adaptogen capsule jar paired with fast-absorbing chamomile evening dropper tincture.',
  9198.00,
  4599.00,
  4,
  'AE-PHM-412',
  'Aetherial Apothecary',
  '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
  1,
  1,
  1,
  '["60 vegan capsules + 50ml amber glass dropper","Lab-tested for purity & heavy metals","Alcohol-free botanical extraction"]',
  '[{"name":"Supply","options":["30-Day Bundle","60-Day Refill"]}]'
),
(
  'prod-5',
  'cat-grocery',
  'Kaori Uji Ceremonial Matcha & Whisk Set',
  'kaori-uji-ceremonial-matcha-whisk-set',
  'First-harvest stone-ground Uji green tea sealed in an airtight sage tin, paired with a hand-thrown stoneware chawan and bamboo whisk.',
  'First-harvest stone-ground Uji green tea sealed in an airtight sage tin, paired with a hand-thrown stoneware chawan and bamboo whisk.',
  3599.00,
  NULL,
  46,
  'KA-GRC-502',
  'Kaori Provisions',
  '/src/assets/images/prod_matcha_set_1795504132558.jpg',
  1,
  0,
  1,
  '["Single-cultivar shade-grown Uji harvest","Dishwasher-safe speckled stoneware bowl","Includes 80-prong bamboo chasen whisk"]',
  '[{"name":"Pack","options":["40g Tin + Bowl Set","40g Refill Tin"]}]'
),
(
  'prod-6',
  'cat-electronics',
  'Sonora Pulse Titanium Fitness Watch',
  'sonora-pulse-titanium-fitness-watch',
  'Lightweight Grade-5 titanium smartwatch featuring multi-band GPS, continuous heart-rate telemetry, 7-day battery life, and breathable nylon loop.',
  'Lightweight Grade-5 titanium smartwatch featuring multi-band GPS, continuous heart-rate telemetry, 7-day battery life, and breathable nylon loop.',
  47398.00,
  23699.00,
  3,
  'SN-WCH-118',
  'Sonora Acoustics',
  '/src/assets/images/prod_smart_watch_1795504133818.jpg',
  1,
  1,
  1,
  '["Sapphire crystal always-on OLED display","50m water resistance for lap swimming","Compatible with Android & iOS companion sync"]',
  '[{"name":"Case Size","options":["41mm Titanium","45mm Titanium"]},{"name":"Band","options":["Woven Charcoal","Alpine Slate"]}]'
),
(
  'prod-7',
  'cat-grocery',
  'Origin Roast Ethiopia Yirgacheffe Whole Bean',
  'origin-roast-ethiopia-yirgacheffe-whole-bean',
  'Washed high-altitude Ethiopian specialty coffee roasted weekly in small batches with tasting notes of bergamot, jasmine, and honey.',
  'Washed high-altitude Ethiopian specialty coffee roasted weekly in small batches with tasting notes of bergamot, jasmine, and honey.',
  3798.00,
  1899.00,
  64,
  'KA-GRC-515',
  'Kaori Provisions',
  '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
  0,
  1,
  1,
  '["100% single-origin washed heirloom varietals","Roasted to order every Tuesday & Friday","Compostable linen-lined kraft bag"]',
  '[{"name":"Grind","options":["Whole Bean (350g)","Espresso Fine","Pour Over"]}]'
),
(
  'prod-8',
  'cat-home',
  'Arc Anodized Aluminum Laptop Riser',
  'arc-anodized-aluminum-laptop-riser',
  'Single-piece CNC-bent matte aluminum desk stand designed for ergonomic eye-level posture and passive thermal airflow.',
  'Single-piece CNC-bent matte aluminum desk stand designed for ergonomic eye-level posture and passive thermal airflow.',
  10998.00,
  5499.00,
  19,
  'CH-DSK-219',
  'Crema & Hearth',
  '/src/assets/images/hero_modern_living_1795504130355.jpg',
  0,
  1,
  1,
  '["Supports laptops up to 16 inches","Silicone anti-slip cradle pads","Rear cable pass-through channel"]',
  '[{"name":"Finish","options":["Anodized Charcoal","Raw Silver"]}]'
),
(
  'prod-9',
  'cat-grocery',
  'Verde Harvest No. 7 Extra Virgin Olive Oil',
  'verde-harvest-no7-extra-virgin-olive-oil',
  'Early-harvest cold-pressed extra virgin olive oil bottled in UV-protected dark glass for bright peppery finishing and everyday cooking.',
  'Early-harvest cold-pressed extra virgin olive oil bottled in UV-protected dark glass for bright peppery finishing and everyday cooking.',
  4798.00,
  2399.00,
  42,
  'KA-GRC-528',
  'Kaori Provisions',
  '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
  0,
  1,
  1,
  '["Single-estate early October harvest","Cold-extracted within 4 hours of picking","High polyphenol count with citrus aroma"]',
  '[{"name":"Bottle","options":["500ml Glass","750ml Refill"]}]'
),
(
  'prod-10',
  'cat-pharmacy',
  'Aetherial Daily Nourish Magnesium Capsules',
  'aetherial-daily-nourish-magnesium-capsules',
  'Bioavailable magnesium glycinate and calming botanical blend packaged in a refillable matte ceramic-finish apothecary jar.',
  'Bioavailable magnesium glycinate and calming botanical blend packaged in a refillable matte ceramic-finish apothecary jar.',
  2999.00,
  NULL,
  31,
  'AE-PHM-425',
  'Aetherial Apothecary',
  '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
  1,
  0,
  1,
  '["Gentle chelated magnesium for daily recovery","Vegan, non-GMO, and gluten-free formula","Bamboo-sealed matte apothecary jar"]',
  '[{"name":"Count","options":["60 Capsules","120 Capsules"]}]'
),
(
  'prod-11',
  'cat-fashion',
  'Urban Craft Brushed Twill Field Shirt',
  'urban-craft-brushed-twill-field-shirt',
  'Midweight brushed cotton utility shirt designed for year-round layering with gusseted cuffs and reinforced collar stays.',
  'Midweight brushed cotton utility shirt designed for year-round layering with gusseted cuffs and reinforced collar stays.',
  14398.00,
  7199.00,
  22,
  'UC-APP-318',
  'Urban Craft Studio',
  '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
  0,
  1,
  1,
  '["8.5oz brushed organic cotton twill","Dual button-flap chest pockets","Machine washable cold, hang dry"]',
  '[{"name":"Size","options":["S","M","L","XL"]}]'
),
(
  'prod-12',
  'cat-electronics',
  'Sonora Acoustic Memory-Foam Cushion & Cable Kit',
  'sonora-acoustic-memory-foam-cushion-cable-kit',
  'Replacement acoustic lambskin-feel ear cushions paired with a braided OFC 3.5mm studio monitoring cable for Sonora Studio headphones.',
  'Replacement acoustic lambskin-feel ear cushions paired with a braided OFC 3.5mm studio monitoring cable for Sonora Studio headphones.',
  3999.00,
  NULL,
  37,
  'SN-AUD-129',
  'Sonora Acoustics',
  '/src/assets/images/prod_headphones_1795504131254.jpg',
  0,
  0,
  1,
  '["Tool-free magnetic twist-lock earcup mount","2.0m braided oxygen-free copper audio cable","Zero-loss gold-plated 3.5mm connectors"]',
  '[{"name":"Color","options":["Matte Charcoal","Slate Gray"]}]'
);

-- 7. Product Gallery Images
INSERT IGNORE INTO `product_images` (`id`, `product_id`, `image_url`, `alt_text`, `sort_order`) VALUES
('pimg-prod-1-1', 'prod-1', '/src/assets/images/prod_headphones_1795504131254.jpg', 'Sonora Studio ANC Wireless Headphones', 1),
('pimg-prod-2-1', 'prod-2', '/src/assets/images/prod_espresso_maker_1795504132165.jpg', 'Crema Uno Brushed Steel Espresso Machine', 1),
('pimg-prod-3-1', 'prod-3', '/src/assets/images/prod_cotton_jacket_1795504132077.jpg', 'Urban Craft Heavyweight Organic Overshirt', 1),
('pimg-prod-4-1', 'prod-4', '/src/assets/images/prod_vitamin_serum_1795504132602.jpg', 'Aetherial Calm & Restore Botanical Kit', 1),
('pimg-prod-5-1', 'prod-5', '/src/assets/images/prod_matcha_set_1795504132558.jpg', 'Kaori Uji Ceremonial Matcha & Whisk Set', 1),
('pimg-prod-6-1', 'prod-6', '/src/assets/images/prod_smart_watch_1795504133818.jpg', 'Sonora Pulse Titanium Fitness Watch', 1),
('pimg-prod-7-1', 'prod-7', '/src/assets/images/hero_artisan_grocery_1795504131168.jpg', 'Origin Roast Ethiopia Yirgacheffe Whole Bean', 1),
('pimg-prod-8-1', 'prod-8', '/src/assets/images/hero_modern_living_1795504130355.jpg', 'Arc Anodized Aluminum Laptop Riser', 1),
('pimg-prod-9-1', 'prod-9', '/src/assets/images/hero_artisan_grocery_1795504131168.jpg', 'Verde Harvest No. 7 Extra Virgin Olive Oil', 1),
('pimg-prod-10-1', 'prod-10', '/src/assets/images/prod_vitamin_serum_1795504132602.jpg', 'Aetherial Daily Nourish Magnesium Capsules', 1),
('pimg-prod-11-1', 'prod-11', '/src/assets/images/prod_cotton_jacket_1795504132077.jpg', 'Urban Craft Brushed Twill Field Shirt', 1),
('pimg-prod-12-1', 'prod-12', '/src/assets/images/prod_headphones_1795504131254.jpg', 'Sonora Acoustic Memory-Foam Cushion & Cable Kit', 1);

-- 8. Sample Orders & Line Items
INSERT IGNORE INTO `orders` (
  `id`, `order_number`, `customer_id`, `customer_name`, `customer_email`, `customer_phone`,
  `shipping_address`, `city`, `postal_code`, `source`, `subtotal_amount`, `shipping_fee`,
  `total_amount`, `payment_method`, `payment_status`, `order_status`, `notes`
) VALUES
('ord-1041', 'KM-1041', NULL, 'Maya Lin', 'maya.lin@example.com', '+1 555-302-9914', '742 Evergreen Terrace, Apt 4B', 'Seattle', '98101', 'android', 15999.00, 0.00, 15999.00, 'Cash on Delivery', 'pending', 'Confirmed', 'Leave package with building concierge.'),
('ord-1042', 'KM-1042', NULL, 'Daniel Okafor', 'daniel.o@example.com', '+1 555-781-4402', '128 Market Street', 'Portland', '97204', 'web', 5498.00, 199.00, 5697.00, 'Card on Delivery', 'pending', 'Pending', ''),
('ord-1043', 'KM-1043', NULL, 'Elena Rostova', 'elena.r@example.com', '+1 555-640-1129', '890 Cedar Lane', 'San Francisco', '94107', 'web', 37999.00, 0.00, 37999.00, 'Pay Online (Card)', 'pending', 'Delivered', 'Signature required.');

INSERT IGNORE INTO `order_items` (
  `id`, `order_id`, `product_id`, `sku`, `product_name`, `seller_name`,
  `quantity`, `unit_price`, `selected_options_json`, `image_url`
) VALUES
(1, 'ord-1041', 'prod-1', 'SN-AUD-101', 'Sonora Studio ANC Wireless Headphones', 'Sonora Acoustics', 1, 15999.00, '{"Finish":"Matte Charcoal"}', '/src/assets/images/prod_headphones_1795504131254.jpg'),
(2, 'ord-1042', 'prod-5', 'KA-GRC-502', 'Kaori Uji Ceremonial Matcha & Whisk Set', 'Kaori Provisions', 1, 3599.00, '{"Pack":"40g Tin + Bowl Set"}', '/src/assets/images/prod_matcha_set_1795504132558.jpg'),
(3, 'ord-1042', 'prod-7', 'KA-GRC-515', 'Origin Roast Ethiopia Yirgacheffe Whole Bean', 'Kaori Provisions', 1, 1899.00, '{"Grind":"Whole Bean (350g)"}', '/src/assets/images/hero_artisan_grocery_1795504131168.jpg'),
(4, 'ord-1043', 'prod-2', 'CH-ESP-204', 'Crema Uno Brushed Steel Espresso Machine', 'Crema & Hearth', 1, 37999.00, '{"Voltage":"120V North America"}', '/src/assets/images/prod_espresso_maker_1795504132165.jpg');

-- 9. Sample Product Reviews
INSERT IGNORE INTO `product_reviews` (
  `id`, `product_id`, `user_id`, `author_name`, `rating`, `title`, `comment`, `verified_purchase`
) VALUES
('rev-1', 'prod-1', NULL, 'Maya Lin', 5, 'Balanced studio sound and all-day comfort', 'Noise cancellation cuts out office chatter completely, and the replaceable memory-foam cushions stay comfortable through 6-hour flights.', 1),
('rev-2', 'prod-1', NULL, 'Liam Patel', 4, 'Crisp highs and reliable multipoint Bluetooth', 'Switches smoothly between my laptop and phone. Battery easily lasts the full workweek between USB-C charges.', 1),
('rev-3', 'prod-2', NULL, 'Elena Rostova', 5, 'Fast heat-up and consistent microfoam', 'PID temperature stability makes pulling back-to-back double shots effortless. Brushed steel housing feels rock solid on the counter.', 1),
('rev-4', 'prod-5', NULL, 'Daniel Okafor', 5, 'Vibrant shade and smooth umami finish', 'Whisks into a fine crema with zero bitterness. Having the ceramic bowl and bamboo chasen included makes it ready out of the box.', 1);

-- 10. Default empty admin credentials row (falls back to ADMIN_PASSCODE in .env or first-time setup in /admin)
INSERT IGNORE INTO `admin_credentials` (`id`, `password_hash`, `api_key_hash`) VALUES (1, NULL, NULL);

SET FOREIGN_KEY_CHECKS = 1;
