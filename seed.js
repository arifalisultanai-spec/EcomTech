import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function splitSqlStatements(sql) {
  const withoutLineComments = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  return withoutLineComments
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function runSeed() {
  const host = process.env.DB_HOST?.trim();
  const user = process.env.DB_USER?.trim();
  const database = process.env.DB_NAME?.trim();

  if (!host || !user || !database) {
    console.error(
      'Missing MySQL environment variables. Please set DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME in .env before running npm run seed.'
    );
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.DB_PORT) || 3306,
    user,
    password: process.env.DB_PASSWORD ?? '',
    database,
    charset: 'utf8mb4',
  });

  console.log(`Connected to MySQL database "${database}" on ${host}...`);

  try {
    // 1. Ensure schema tables exist using bundled schema.sql
    const schemaPath = path.resolve(process.cwd(), 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      const statements = splitSqlStatements(schemaSql);
      for (const stmt of statements) {
        await connection.query(stmt);
      }
      console.log('Verified database schema from schema.sql.');
    }

    await connection.beginTransaction();

    // 2. Seed site_settings (only insert if empty so admin customizations are preserved)
    const [existingSettings] = await connection.query(
      'SELECT id FROM site_settings LIMIT 1'
    );
    const extraConfig = {
      contactSectionTitle: 'Customer Support',
      contactSectionSubtitle:
        'Direct channels for order assistance, warranty claims, and general inquiries.',
      contactEmailLabel: 'Email Support',
      contactEmailNote: 'Typical reply within 1 business day.',
      contactPhoneLabel: 'Phone Line',
      contactPhoneNote: 'Speak directly with an order specialist.',
      contactAddressLabel: 'Headquarters & Returns',
      contactHoursLabel: 'Support Hours',
      contactHoursValue: 'Mon – Fri · 9:00 AM – 6:00 PM IST',
      contactHoursNote: 'Saturday inquiries answered first thing Monday.',
      contactTrackPrompt: 'Checking a shipment status?',
      saleSectionTitle: 'Sale UPTO 50% OFF',
      saleSectionSubtitle:
        'Limited-time markdowns up to 50% off on 8 selected items across the store.',
      latestSectionTitle: 'Latest Collection',
      latestSectionSubtitle:
        'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.',
      latestProductIds: [
        'prod-12',
        'prod-11',
        'prod-10',
        'prod-9',
        'prod-8',
        'prod-7',
        'prod-6',
        'prod-5',
        'prod-4',
        'prod-3',
        'prod-2',
        'prod-1',
      ],
      spotlights: [
        {
          id: 'spot-1',
          name: 'Sonora Acoustics',
          vertical: 'Electronics & Audio',
          summary:
            'Studio-tuned wireless headphones and wearables engineered with replaceable cushions and 40-hour battery life.',
          productCountLabel: 'Audio & Tech Seller',
          imageUrl: '/src/assets/images/prod_headphones_1795504131254.jpg',
        },
        {
          id: 'spot-2',
          name: 'Crema & Hearth',
          vertical: 'Home & Kitchen',
          summary:
            'Compact stainless espresso hardware and stoneware crafted for residential kitchens.',
          productCountLabel: 'Appliances & Home Seller',
          imageUrl: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
        },
        {
          id: 'spot-3',
          name: 'Aetherial Apothecary',
          vertical: 'Pharmacy & Wellness',
          summary:
            'Third-party tested botanical drops, daily vitamins, and amber-glass skincare essentials.',
          productCountLabel: 'Wellness & Care Seller',
          imageUrl: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
        },
      ],
    };

    if (existingSettings.length === 0) {
      await connection.query(
        `INSERT INTO site_settings (
          site_name, logo_text, tagline, logo_url, favicon_url,
          primary_color, secondary_color, support_email, support_phone,
          whatsapp_number, address, currency_code, currency_symbol,
          free_shipping_threshold, announcement_text, meta_title,
          meta_description, extra_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          process.env.STORE_NAME?.trim() || 'TechAiMart',
          process.env.STORE_NAME?.trim() || 'TechAiMart',
          'Everyday essentials across electronics, home kitchen, wardrobe, pharmacy, and pantry.',
          '',
          '',
          process.env.STORE_ACCENT_COLOR?.trim() || '#4338CA',
          '#0F172A',
          'arifali@techaimart.com',
          '+91-786-1056-786',
          '+91-786-1056-786',
          '26 Commerce Way, Colony ward art, India, OR',
          'INR',
          process.env.STORE_CURRENCY_SYMBOL?.trim() || '₹',
          6000,
          'Complimentary express shipping on orders over ₹6,000 · Web storefront & native Android REST API ready',
          'TechAiMart - Get Easily Product',
          'TechAiMart - Get Easily Product. Multi-purpose e-commerce storefront, shared REST API backend, and structured admin panel for web and native Android apps.',
          JSON.stringify(extraConfig),
        ]
      );
    }

    // 3. Seed page_sections
    const pageSections = [
      [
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
        1,
      ],
      [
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
        1,
      ],
      [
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
        1,
      ],
      [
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
        1,
      ],
      [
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
        1,
      ],
      [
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
        0,
      ],
      [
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
        1,
      ],
    ];

    for (const s of pageSections) {
      await connection.query(
        `INSERT IGNORE INTO page_sections (
          id, section_key, title, subtitle, description, button_text,
          button_link, image_url, mobile_image_url, display_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        s
      );
    }

    // 4. Seed media_library
    const mediaAssets = [
      [
        'med-hero-1',
        'hero_modern_living_1795504130355.jpg',
        '/src/assets/images/hero_modern_living_1795504130355.jpg',
        'local',
        'Modern workspace and audio collection hero banner',
        184320,
        'image/jpeg',
      ],
      [
        'med-hero-2',
        'hero_artisan_grocery_1795504131168.jpg',
        '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
        'local',
        'Artisan pantry and wellness hero banner',
        176400,
        'image/jpeg',
      ],
      [
        'med-prod-1',
        'prod_headphones_1795504131254.jpg',
        '/src/assets/images/prod_headphones_1795504131254.jpg',
        'local',
        'Studio ANC wireless headphones',
        98400,
        'image/jpeg',
      ],
      [
        'med-prod-2',
        'prod_espresso_maker_1795504132165.jpg',
        '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
        'local',
        'Barista Pro compact espresso machine',
        112000,
        'image/jpeg',
      ],
      [
        'med-prod-3',
        'prod_cotton_jacket_1795504132077.jpg',
        '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
        'local',
        'Heavyweight organic cotton overshirt',
        105200,
        'image/jpeg',
      ],
      [
        'med-prod-4',
        'prod_vitamin_serum_1795504132602.jpg',
        '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
        'local',
        'Botanical vitamin C serum',
        91200,
        'image/jpeg',
      ],
      [
        'med-prod-5',
        'prod_matcha_set_1795504132558.jpg',
        '/src/assets/images/prod_matcha_set_1795504132558.jpg',
        'local',
        'Ceremonial Uji matcha and ceramic bowl set',
        109400,
        'image/jpeg',
      ],
      [
        'med-prod-6',
        'prod_smart_watch_1795504133818.jpg',
        '/src/assets/images/prod_smart_watch_1795504133818.jpg',
        'local',
        'Anodized titanium smartwatch',
        101800,
        'image/jpeg',
      ],
    ];

    for (const m of mediaAssets) {
      await connection.query(
        `INSERT IGNORE INTO media_library (
          id, file_name, file_url, storage_type, alt_text, file_size, mime_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        m
      );
    }

    // 5. Seed navigation_links
    const navLinks = [
      ['nav-h-1', 'header', 'Home', '/', 1, 1],
      ['nav-h-2', 'header', 'Deals', '/catalog/deals', 2, 1],
      ['nav-h-3', 'header', 'Track Order', '/track-order', 3, 1],
      ['nav-h-4', 'header', 'Contact Us', '/contact', 4, 1],
      ['nav-f1-1', 'footer_col_1', 'All Products', '/catalog', 1, 1],
      ['nav-f1-2', 'footer_col_1', 'All Categories', '/categories', 2, 1],
      ['nav-f1-3', 'footer_col_1', 'Flash Deals', '/catalog/deals', 3, 1],
      ['nav-f1-4', 'footer_col_1', 'Track an Order', '/track-order', 4, 1],
      ['nav-f1-5', 'footer_col_1', 'Contact Us', '/contact', 5, 1],
      ['nav-f2-1', 'footer_col_2', 'Admin Console (/admin)', '/admin', 1, 1],
      ['nav-f2-2', 'footer_col_2', 'REST API Health (/api/health)', '/api/health', 2, 1],
      ['nav-f2-3', 'footer_col_2', 'Store Config JSON', '/api/config', 3, 1],
    ];

    for (const nav of navLinks) {
      await connection.query(
        `INSERT IGNORE INTO navigation_links (
          id, menu_location, label, url, display_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        nav
      );
    }

    // 6. Seed categories
    const categories = [
      [
        'cat-electronics',
        'Electronics',
        'electronics',
        '/src/assets/images/prod_headphones_1795504131254.jpg',
        '/src/assets/images/prod_headphones_1795504131254.jpg',
        'Wireless audio, smartwatches, and everyday desk gear.',
        1,
        1,
      ],
      [
        'cat-home',
        'Home & Kitchen',
        'home-kitchen',
        '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
        '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
        'Countertop espresso makers, brewing tools, and living accents.',
        2,
        1,
      ],
      [
        'cat-fashion',
        'Apparel',
        'apparel',
        '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
        '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
        'Heavyweight organic cotton outerwear and everyday wardrobe layers.',
        3,
        1,
      ],
      [
        'cat-pharmacy',
        'Pharmacy & Wellness',
        'pharmacy-wellness',
        '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
        '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
        'Daily supplements, restorative botanical drops, and personal care.',
        4,
        1,
      ],
      [
        'cat-grocery',
        'Grocery & Pantry',
        'grocery-pantry',
        '/src/assets/images/prod_matcha_set_1795504132558.jpg',
        '/src/assets/images/prod_matcha_set_1795504132558.jpg',
        'Ceremonial matcha, single-origin coffee, and artisan pantry staples.',
        5,
        1,
      ],
    ];

    for (const c of categories) {
      await connection.query(
        `INSERT IGNORE INTO categories (
          id, name, slug, icon_url, banner_url, description, display_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        c
      );
    }

    // 7. Seed products + product_images
    const products = [
      {
        id: 'prod-1',
        category_id: 'cat-electronics',
        name: 'Sonora Studio ANC Wireless Headphones',
        slug: 'sonora-studio-anc-wireless-headphones',
        description:
          'Closed-back over-ear wireless headphones with hybrid active noise cancellation, 45-hour battery life, and memory-foam acoustic earcups.',
        price: 31998,
        discount_price: 15999,
        stock: 28,
        sku: 'SN-AUD-101',
        seller_name: 'Sonora Acoustics',
        image: '/src/assets/images/prod_headphones_1795504131254.jpg',
        featured: 1,
        flash_deal: 1,
        highlights: [
          '45-hour USB-C fast-charge battery',
          'Dual-device Bluetooth 5.3 pairing',
          'Detachable braided 3.5mm studio cable included',
        ],
        variants: [{ name: 'Finish', options: ['Matte Charcoal', 'Warm Stone'] }],
      },
      {
        id: 'prod-2',
        category_id: 'cat-home',
        name: 'Crema Uno Brushed Steel Espresso Machine',
        slug: 'crema-uno-brushed-steel-espresso-machine',
        description:
          'Compact 15-bar residential espresso brewer featuring a commercial 58mm walnut portafilter, PID temperature stability, and articulated steam wand.',
        price: 75998,
        discount_price: 37999,
        stock: 11,
        sku: 'CH-ESP-204',
        seller_name: 'Crema & Hearth',
        image: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
        featured: 1,
        flash_deal: 1,
        highlights: [
          '9-bar calibrated extraction pressure gauge',
          'Removable 1.8L water reservoir',
          'Includes single & double stainless filter baskets',
        ],
        variants: [
          { name: 'Voltage', options: ['120V North America', '230V EU/UK'] },
        ],
      },
      {
        id: 'prod-3',
        category_id: 'cat-fashion',
        name: 'Urban Craft Heavyweight Organic Overshirt',
        slug: 'urban-craft-heavyweight-organic-overshirt',
        description:
          'Structured 11oz brushed organic cotton twill overshirt tailored with twin chest utility pockets and corozo nut buttons.',
        price: 8299,
        discount_price: null,
        stock: 34,
        sku: 'UC-APP-309',
        seller_name: 'Urban Craft Studio',
        image: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
        featured: 1,
        flash_deal: 0,
        highlights: [
          '100% GOTS-certified organic cotton twill',
          'Pre-washed for zero shrinkage',
          'Reinforced felled seams',
        ],
        variants: [
          { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
          { name: 'Color', options: ['Slate Indigo', 'Sandstone'] },
        ],
      },
      {
        id: 'prod-4',
        category_id: 'cat-pharmacy',
        name: 'Aetherial Calm & Restore Botanical Kit',
        slug: 'aetherial-calm-restore-botanical-kit',
        description:
          'Pharmacist-formulated daily magnesium & adaptogen capsule jar paired with fast-absorbing chamomile evening dropper tincture.',
        price: 9198,
        discount_price: 4599,
        stock: 4,
        sku: 'AE-PHM-412',
        seller_name: 'Aetherial Apothecary',
        image: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
        featured: 1,
        flash_deal: 1,
        highlights: [
          '60 vegan capsules + 50ml amber glass dropper',
          'Lab-tested for purity & heavy metals',
          'Alcohol-free botanical extraction',
        ],
        variants: [{ name: 'Supply', options: ['30-Day Bundle', '60-Day Refill'] }],
      },
      {
        id: 'prod-5',
        category_id: 'cat-grocery',
        name: 'Kaori Uji Ceremonial Matcha & Whisk Set',
        slug: 'kaori-uji-ceremonial-matcha-whisk-set',
        description:
          'First-harvest stone-ground Uji green tea sealed in an airtight sage tin, paired with a hand-thrown stoneware chawan and bamboo whisk.',
        price: 3599,
        discount_price: null,
        stock: 46,
        sku: 'KA-GRC-502',
        seller_name: 'Kaori Provisions',
        image: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
        featured: 1,
        flash_deal: 0,
        highlights: [
          'Single-cultivar shade-grown Uji harvest',
          'Dishwasher-safe speckled stoneware bowl',
          'Includes 80-prong bamboo chasen whisk',
        ],
        variants: [{ name: 'Pack', options: ['40g Tin + Bowl Set', '40g Refill Tin'] }],
      },
      {
        id: 'prod-6',
        category_id: 'cat-electronics',
        name: 'Sonora Pulse Titanium Fitness Watch',
        slug: 'sonora-pulse-titanium-fitness-watch',
        description:
          'Lightweight Grade-5 titanium smartwatch featuring multi-band GPS, continuous heart-rate telemetry, 7-day battery life, and breathable nylon loop.',
        price: 47398,
        discount_price: 23699,
        stock: 3,
        sku: 'SN-WCH-118',
        seller_name: 'Sonora Acoustics',
        image: '/src/assets/images/prod_smart_watch_1795504133818.jpg',
        featured: 1,
        flash_deal: 1,
        highlights: [
          'Sapphire crystal always-on OLED display',
          '50m water resistance for lap swimming',
          'Compatible with Android & iOS companion sync',
        ],
        variants: [
          { name: 'Case Size', options: ['41mm Titanium', '45mm Titanium'] },
          { name: 'Band', options: ['Woven Charcoal', 'Alpine Slate'] },
        ],
      },
      {
        id: 'prod-7',
        category_id: 'cat-grocery',
        name: 'Origin Roast Ethiopia Yirgacheffe Whole Bean',
        slug: 'origin-roast-ethiopia-yirgacheffe-whole-bean',
        description:
          'Washed high-altitude Ethiopian specialty coffee roasted weekly in small batches with tasting notes of bergamot, jasmine, and honey.',
        price: 3798,
        discount_price: 1899,
        stock: 64,
        sku: 'KA-GRC-515',
        seller_name: 'Kaori Provisions',
        image: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
        featured: 0,
        flash_deal: 1,
        highlights: [
          '100% single-origin washed heirloom varietals',
          'Roasted to order every Tuesday & Friday',
          'Compostable linen-lined kraft bag',
        ],
        variants: [
          {
            name: 'Grind',
            options: ['Whole Bean (350g)', 'Espresso Fine', 'Pour Over'],
          },
        ],
      },
      {
        id: 'prod-8',
        category_id: 'cat-home',
        name: 'Arc Anodized Aluminum Laptop Riser',
        slug: 'arc-anodized-aluminum-laptop-riser',
        description:
          'Single-piece CNC-bent matte aluminum desk stand designed for ergonomic eye-level posture and passive thermal airflow.',
        price: 10998,
        discount_price: 5499,
        stock: 19,
        sku: 'CH-DSK-219',
        seller_name: 'Crema & Hearth',
        image: '/src/assets/images/hero_modern_living_1795504130355.jpg',
        featured: 0,
        flash_deal: 1,
        highlights: [
          'Supports laptops up to 16 inches',
          'Silicone anti-slip cradle pads',
          'Rear cable pass-through channel',
        ],
        variants: [
          { name: 'Finish', options: ['Anodized Charcoal', 'Raw Silver'] },
        ],
      },
      {
        id: 'prod-9',
        category_id: 'cat-grocery',
        name: 'Verde Harvest No. 7 Extra Virgin Olive Oil',
        slug: 'verde-harvest-no7-extra-virgin-olive-oil',
        description:
          'Early-harvest cold-pressed extra virgin olive oil bottled in UV-protected dark glass for bright peppery finishing and everyday cooking.',
        price: 4798,
        discount_price: 2399,
        stock: 42,
        sku: 'KA-GRC-528',
        seller_name: 'Kaori Provisions',
        image: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
        featured: 0,
        flash_deal: 1,
        highlights: [
          'Single-estate early October harvest',
          'Cold-extracted within 4 hours of picking',
          'High polyphenol count with citrus aroma',
        ],
        variants: [{ name: 'Bottle', options: ['500ml Glass', '750ml Refill'] }],
      },
      {
        id: 'prod-10',
        category_id: 'cat-pharmacy',
        name: 'Aetherial Daily Nourish Magnesium Capsules',
        slug: 'aetherial-daily-nourish-magnesium-capsules',
        description:
          'Bioavailable magnesium glycinate and calming botanical blend packaged in a refillable matte ceramic-finish apothecary jar.',
        price: 2999,
        discount_price: null,
        stock: 31,
        sku: 'AE-PHM-425',
        seller_name: 'Aetherial Apothecary',
        image: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
        featured: 1,
        flash_deal: 0,
        highlights: [
          'Gentle chelated magnesium for daily recovery',
          'Vegan, non-GMO, and gluten-free formula',
          'Bamboo-sealed matte apothecary jar',
        ],
        variants: [{ name: 'Count', options: ['60 Capsules', '120 Capsules'] }],
      },
      {
        id: 'prod-11',
        category_id: 'cat-fashion',
        name: 'Urban Craft Brushed Twill Field Shirt',
        slug: 'urban-craft-brushed-twill-field-shirt',
        description:
          'Midweight brushed cotton utility shirt designed for year-round layering with gusseted cuffs and reinforced collar stays.',
        price: 14398,
        discount_price: 7199,
        stock: 22,
        sku: 'UC-APP-318',
        seller_name: 'Urban Craft Studio',
        image: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
        featured: 0,
        flash_deal: 1,
        highlights: [
          '8.5oz brushed organic cotton twill',
          'Dual button-flap chest pockets',
          'Machine washable cold, hang dry',
        ],
        variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }],
      },
      {
        id: 'prod-12',
        category_id: 'cat-electronics',
        name: 'Sonora Acoustic Memory-Foam Cushion & Cable Kit',
        slug: 'sonora-acoustic-memory-foam-cushion-cable-kit',
        description:
          'Replacement acoustic lambskin-feel ear cushions paired with a braided OFC 3.5mm studio monitoring cable for Sonora Studio headphones.',
        price: 3999,
        discount_price: null,
        stock: 37,
        sku: 'SN-AUD-129',
        seller_name: 'Sonora Acoustics',
        image: '/src/assets/images/prod_headphones_1795504131254.jpg',
        featured: 0,
        flash_deal: 0,
        highlights: [
          'Tool-free magnetic twist-lock earcup mount',
          '2.0m braided oxygen-free copper audio cable',
          'Zero-loss gold-plated 3.5mm connectors',
        ],
        variants: [
          { name: 'Color', options: ['Matte Charcoal', 'Slate Gray'] },
        ],
      },
    ];

    for (const p of products) {
      await connection.query(
        `INSERT IGNORE INTO products (
          id, category_id, name, slug, short_description, full_description,
          price, discount_price, stock_quantity, sku, seller_name, main_image_url,
          is_featured, is_flash_deal, is_active, highlights_json, variants_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          p.id,
          p.category_id,
          p.name,
          p.slug,
          p.description.slice(0, 300),
          p.description,
          p.price,
          p.discount_price,
          p.stock,
          p.sku,
          p.seller_name,
          p.image,
          p.featured,
          p.flash_deal,
          JSON.stringify(p.highlights),
          JSON.stringify(p.variants),
        ]
      );

      await connection.query(
        `INSERT IGNORE INTO product_images (id, product_id, image_url, alt_text, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [`pimg-${p.id}-1`, p.id, p.image, p.name, 1]
      );
    }

    // 8. Seed sample orders & reviews
    const sampleOrders = [
      {
        id: 'ord-1041',
        orderNumber: 'KM-1041',
        source: 'android',
        status: 'Confirmed',
        paymentMethod: 'Cash on Delivery',
        name: 'Maya Lin',
        email: 'maya.lin@example.com',
        phone: '+1 555-302-9914',
        address: '742 Evergreen Terrace, Apt 4B',
        city: 'Seattle',
        postalCode: '98101',
        subtotal: 15999,
        shipping: 0,
        total: 15999,
        notes: 'Leave package with building concierge.',
        items: [
          {
            productId: 'prod-1',
            sku: 'SN-AUD-101',
            title: 'Sonora Studio ANC Wireless Headphones',
            sellerName: 'Sonora Acoustics',
            qty: 1,
            price: 15999,
            options: { Finish: 'Matte Charcoal' },
            image: '/src/assets/images/prod_headphones_1795504131254.jpg',
          },
        ],
      },
      {
        id: 'ord-1042',
        orderNumber: 'KM-1042',
        source: 'web',
        status: 'Pending',
        paymentMethod: 'Card on Delivery',
        name: 'Daniel Okafor',
        email: 'daniel.o@example.com',
        phone: '+1 555-781-4402',
        address: '128 Market Street',
        city: 'Portland',
        postalCode: '97204',
        subtotal: 5498,
        shipping: 199,
        total: 5697,
        notes: '',
        items: [
          {
            productId: 'prod-5',
            sku: 'KA-GRC-502',
            title: 'Kaori Uji Ceremonial Matcha & Whisk Set',
            sellerName: 'Kaori Provisions',
            qty: 1,
            price: 3599,
            options: { Pack: '40g Tin + Bowl Set' },
            image: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
          },
          {
            productId: 'prod-7',
            sku: 'KA-GRC-515',
            title: 'Origin Roast Ethiopia Yirgacheffe Whole Bean',
            sellerName: 'Kaori Provisions',
            qty: 1,
            price: 1899,
            options: { Grind: 'Whole Bean (350g)' },
            image: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
          },
        ],
      },
      {
        id: 'ord-1043',
        orderNumber: 'KM-1043',
        source: 'web',
        status: 'Delivered',
        paymentMethod: 'Pay Online (Card)',
        name: 'Elena Rostova',
        email: 'elena.r@example.com',
        phone: '+1 555-640-1129',
        address: '890 Cedar Lane',
        city: 'San Francisco',
        postalCode: '94107',
        subtotal: 37999,
        shipping: 0,
        total: 37999,
        notes: 'Signature required.',
        items: [
          {
            productId: 'prod-2',
            sku: 'CH-ESP-204',
            title: 'Crema Uno Brushed Steel Espresso Machine',
            sellerName: 'Crema & Hearth',
            qty: 1,
            price: 37999,
            options: { Voltage: '120V North America' },
            image: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
          },
        ],
      },
    ];

    for (const o of sampleOrders) {
      const [inserted] = await connection.query(
        `INSERT IGNORE INTO orders (
          id, order_number, customer_id, customer_name, customer_email, customer_phone,
          shipping_address, city, postal_code, source, subtotal_amount, shipping_fee,
          total_amount, payment_method, payment_status, order_status, notes
        ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
        [
          o.id,
          o.orderNumber,
          o.name,
          o.email,
          o.phone,
          o.address,
          o.city,
          o.postalCode,
          o.source,
          o.subtotal,
          o.shipping,
          o.total,
          o.paymentMethod,
          o.status,
          o.notes,
        ]
      );

      if (inserted.affectedRows > 0) {
        for (const item of o.items) {
          await connection.query(
            `INSERT INTO order_items (
              order_id, product_id, sku, product_name, seller_name,
              quantity, unit_price, selected_options_json, image_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              o.id,
              item.productId,
              item.sku,
              item.title,
              item.sellerName,
              item.qty,
              item.price,
              JSON.stringify(item.options),
              item.image,
            ]
          );
        }
      }
    }

    const reviews = [
      [
        'rev-1',
        'prod-1',
        null,
        'Maya Lin',
        5,
        'Balanced studio sound and all-day comfort',
        'Noise cancellation cuts out office chatter completely, and the replaceable memory-foam cushions stay comfortable through 6-hour flights.',
        1,
      ],
      [
        'rev-2',
        'prod-1',
        null,
        'Liam Patel',
        4,
        'Crisp highs and reliable multipoint Bluetooth',
        'Switches smoothly between my laptop and phone. Battery easily lasts the full workweek between USB-C charges.',
        1,
      ],
      [
        'rev-3',
        'prod-2',
        null,
        'Elena Rostova',
        5,
        'Fast heat-up and consistent microfoam',
        'PID temperature stability makes pulling back-to-back double shots effortless. Brushed steel housing feels rock solid on the counter.',
        1,
      ],
      [
        'rev-4',
        'prod-5',
        null,
        'Daniel Okafor',
        5,
        'Vibrant shade and smooth umami finish',
        'Whisks into a fine crema with zero bitterness. Having the ceramic bowl and bamboo chasen included makes it ready out of the box.',
        1,
      ],
    ];

    for (const r of reviews) {
      await connection.query(
        `INSERT IGNORE INTO product_reviews (
          id, product_id, user_id, author_name, rating, title, comment, verified_purchase
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        r
      );
    }

    // 9. Initialize admin_credentials row if missing
    const [credRows] = await connection.query(
      'SELECT id FROM admin_credentials LIMIT 1'
    );
    if (credRows.length === 0) {
      const envPass = process.env.ADMIN_PASSCODE?.trim();
      const passHash = envPass ? hashPasswordScrypt(envPass) : null;
      await connection.query(
        'INSERT INTO admin_credentials (password_hash, api_key_hash) VALUES (?, NULL)',
        [passHash]
      );
    }

    await connection.commit();
    console.log('Seed completed successfully. TechAiMart database is ready.');
  } catch (err) {
    await connection.rollback();
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

runSeed();
