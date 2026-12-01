import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Category,
  ContactMessage,
  CustomerUser,
  MediaAsset,
  NavigationLink,
  Order,
  OrderStatus,
  PageSection,
  Product,
  ProductReview,
  RefundRequest,
  SiteSettings,
  StoreConfig,
  WalletTransaction,
} from '../src/shared/types.ts';

export interface AdminCredentials {
  passwordHash: string | null;
  apiKeyHash: string | null;
}

export interface StoredCustomerUser extends CustomerUser {
  passwordHash: string;
}

export interface DatabaseState {
  storeConfig: StoreConfig;
  pageSections: PageSection[];
  mediaLibrary: MediaAsset[];
  navigationLinks: NavigationLink[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  users: StoredCustomerUser[];
  reviews: ProductReview[];
  refunds: RefundRequest[];
  walletTransactions: WalletTransaction[];
  contactMessages: ContactMessage[];
  admin: AdminCredentials;
}

const DATA_DIR = process.env.DATA_DIR?.trim()
  ? path.resolve(process.env.DATA_DIR.trim())
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export function createSeedData(): {
  storeConfig: StoreConfig;
  pageSections: PageSection[];
  mediaLibrary: MediaAsset[];
  navigationLinks: NavigationLink[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  reviews: ProductReview[];
} {
  const now = new Date('2026-11-20T10:00:00.000Z').toISOString();

  const storeConfig: StoreConfig = {
    storeName: process.env.STORE_NAME?.trim() || 'TechAiMart',
    logoText: process.env.STORE_NAME?.trim() || 'TechAiMart',
    tagline:
      'Everyday essentials across electronics, home kitchen, wardrobe, pharmacy, and pantry.',
    logoUrl: '',
    faviconUrl: '',
    accentColor: process.env.STORE_ACCENT_COLOR?.trim() || '#4338CA',
    secondaryColor: '#0F172A',
    currencyCode: 'INR',
    currencySymbol: process.env.STORE_CURRENCY_SYMBOL?.trim() || '₹',
    freeShippingThreshold: 6000,
    announcementText:
      'Complimentary express shipping on orders over ₹6,000 · Web storefront & native Android REST API ready',
    contactEmail: 'support@techaimart.com',
    contactPhone: '+91-786-1056-786',
    whatsappNumber: '+91-786-1056-786',
    supportAddress: '26 Commerce Way, Colony ward art, India, OR',
    metaTitle: 'TechAiMart - Get Easily Product',
    metaDescription:
      'TechAiMart - Get Easily Product. Multi-purpose e-commerce storefront, shared REST API backend, and structured admin panel for web and native Android apps.',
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
    heroSlides: [
      {
        id: 'hero-1',
        eyebrow: 'New Workspace & Audio Collection',
        title: 'Precision hardware for quiet, focused spaces.',
        subtitle:
          'Curated wireless audio, anodized wearables, and countertop appliances shipped directly from verified brands.',
        ctaLabel: 'Shop Electronics',
        targetCategory: 'electronics',
        imageUrl: '/src/assets/images/hero_modern_living_1795504130355.jpg',
      },
      {
        id: 'hero-2',
        eyebrow: 'Daily Pantry & Apothecary',
        title: 'Fresh provisions and restorative wellness staples.',
        subtitle:
          'Small-batch ceremonial matcha, cold-pressed oils, and pharmacist-formulated daily supplements.',
        ctaLabel: 'Explore Pantry & Wellness',
        targetCategory: 'grocery-pantry',
        imageUrl: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
      },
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
  };

  const categories: Category[] = [
    {
      id: 'cat-electronics',
      name: 'Electronics',
      slug: 'electronics',
      description: 'Wireless audio, smartwatches, and everyday desk gear.',
      imageUrl: '/src/assets/images/prod_headphones_1795504131254.jpg',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'cat-home',
      name: 'Home & Kitchen',
      slug: 'home-kitchen',
      description: 'Countertop espresso makers, brewing tools, and living accents.',
      imageUrl: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
      displayOrder: 2,
      createdAt: now,
    },
    {
      id: 'cat-fashion',
      name: 'Apparel',
      slug: 'apparel',
      description: 'Heavyweight organic cotton outerwear and everyday wardrobe layers.',
      imageUrl: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
      displayOrder: 3,
      createdAt: now,
    },
    {
      id: 'cat-pharmacy',
      name: 'Pharmacy & Wellness',
      slug: 'pharmacy-wellness',
      description: 'Daily supplements, restorative botanical drops, and personal care.',
      imageUrl: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
      displayOrder: 4,
      createdAt: now,
    },
    {
      id: 'cat-grocery',
      name: 'Grocery & Pantry',
      slug: 'grocery-pantry',
      description: 'Ceremonial matcha, single-origin coffee, and artisan pantry staples.',
      imageUrl: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
      displayOrder: 5,
      createdAt: now,
    },
  ];

  const products: Product[] = [
    {
      id: 'prod-1',
      sku: 'SN-AUD-101',
      title: 'Sonora Studio ANC Wireless Headphones',
      slug: 'sonora-studio-anc-wireless-headphones',
      description:
        'Closed-back over-ear wireless headphones with hybrid active noise cancellation, 45-hour battery life, and memory-foam acoustic earcups.',
      categoryId: 'cat-electronics',
      categoryName: 'Electronics',
      categorySlug: 'electronics',
      sellerName: 'Sonora Acoustics',
      price: 15999.0,
      compareAtPrice: 31998.0,
      stock: 28,
      imageUrl: '/src/assets/images/prod_headphones_1795504131254.jpg',
      featured: true,
      flashDeal: true,
      variants: [
        { name: 'Finish', options: ['Matte Charcoal', 'Warm Stone'] },
      ],
      highlights: [
        '45-hour USB-C fast-charge battery',
        'Dual-device Bluetooth 5.3 pairing',
        'Detachable braided 3.5mm studio cable included',
      ],
      createdAt: '2026-11-10T09:00:00.000Z',
      updatedAt: '2026-11-18T12:00:00.000Z',
    },
    {
      id: 'prod-2',
      sku: 'CH-ESP-204',
      title: 'Crema Uno Brushed Steel Espresso Machine',
      slug: 'crema-uno-brushed-steel-espresso-machine',
      description:
        'Compact 15-bar residential espresso brewer featuring a commercial 58mm walnut portafilter, PID temperature stability, and articulated steam wand.',
      categoryId: 'cat-home',
      categoryName: 'Home & Kitchen',
      categorySlug: 'home-kitchen',
      sellerName: 'Crema & Hearth',
      price: 37999.0,
      compareAtPrice: 75998.0,
      stock: 11,
      imageUrl: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
      featured: true,
      flashDeal: true,
      variants: [
        { name: 'Voltage', options: ['120V North America', '230V EU/UK'] },
      ],
      highlights: [
        '9-bar calibrated extraction pressure gauge',
        'Removable 1.8L water reservoir',
        'Includes single & double stainless filter baskets',
      ],
      createdAt: '2026-11-12T11:30:00.000Z',
      updatedAt: '2026-11-19T08:15:00.000Z',
    },
    {
      id: 'prod-3',
      sku: 'UC-APP-309',
      title: 'Urban Craft Heavyweight Organic Overshirt',
      slug: 'urban-craft-heavyweight-organic-overshirt',
      description:
        'Structured 11oz brushed organic cotton twill overshirt tailored with twin chest utility pockets and corozo nut buttons.',
      categoryId: 'cat-fashion',
      categoryName: 'Apparel',
      categorySlug: 'apparel',
      sellerName: 'Urban Craft Studio',
      price: 8299.0,
      compareAtPrice: null,
      stock: 34,
      imageUrl: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
      featured: true,
      flashDeal: false,
      variants: [
        { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
        { name: 'Color', options: ['Slate Indigo', 'Sandstone'] },
      ],
      highlights: [
        '100% GOTS-certified organic cotton twill',
        'Pre-washed for zero shrinkage',
        'Reinforced felled seams',
      ],
      createdAt: '2026-11-14T14:20:00.000Z',
      updatedAt: '2026-11-19T09:00:00.000Z',
    },
    {
      id: 'prod-4',
      sku: 'AE-PHM-412',
      title: 'Aetherial Calm & Restore Botanical Kit',
      slug: 'aetherial-calm-restore-botanical-kit',
      description:
        'Pharmacist-formulated daily magnesium & adaptogen capsule jar paired with fast-absorbing chamomile evening dropper tincture.',
      categoryId: 'cat-pharmacy',
      categoryName: 'Pharmacy & Wellness',
      categorySlug: 'pharmacy-wellness',
      sellerName: 'Aetherial Apothecary',
      price: 4599.0,
      compareAtPrice: 9198.0,
      stock: 4,
      imageUrl: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
      featured: true,
      flashDeal: true,
      variants: [
        { name: 'Supply', options: ['30-Day Bundle', '60-Day Refill'] },
      ],
      highlights: [
        '60 vegan capsules + 50ml amber glass dropper',
        'Lab-tested for purity & heavy metals',
        'Alcohol-free botanical extraction',
      ],
      createdAt: '2026-11-16T08:45:00.000Z',
      updatedAt: '2026-11-20T07:10:00.000Z',
    },
    {
      id: 'prod-5',
      sku: 'KA-GRC-502',
      title: 'Kaori Uji Ceremonial Matcha & Whisk Set',
      slug: 'kaori-uji-ceremonial-matcha-whisk-set',
      description:
        'First-harvest stone-ground Uji green tea sealed in an airtight sage tin, paired with a hand-thrown stoneware chawan and bamboo whisk.',
      categoryId: 'cat-grocery',
      categoryName: 'Grocery & Pantry',
      categorySlug: 'grocery-pantry',
      sellerName: 'Kaori Provisions',
      price: 3599.0,
      compareAtPrice: null,
      stock: 46,
      imageUrl: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
      featured: true,
      flashDeal: false,
      variants: [
        { name: 'Pack', options: ['40g Tin + Bowl Set', '40g Refill Tin'] },
      ],
      highlights: [
        'Single-cultivar shade-grown Uji harvest',
        'Dishwasher-safe speckled stoneware bowl',
        'Includes 80-prong bamboo chasen whisk',
      ],
      createdAt: '2026-11-18T15:00:00.000Z',
      updatedAt: '2026-11-20T08:00:00.000Z',
    },
    {
      id: 'prod-6',
      sku: 'SN-WCH-118',
      title: 'Sonora Pulse Titanium Fitness Watch',
      slug: 'sonora-pulse-titanium-fitness-watch',
      description:
        'Lightweight Grade-5 titanium smartwatch featuring multi-band GPS, continuous heart-rate telemetry, 7-day battery life, and breathable nylon loop.',
      categoryId: 'cat-electronics',
      categoryName: 'Electronics',
      categorySlug: 'electronics',
      sellerName: 'Sonora Acoustics',
      price: 23699.0,
      compareAtPrice: 47398.0,
      stock: 3,
      imageUrl: '/src/assets/images/prod_smart_watch_1795504133818.jpg',
      featured: true,
      flashDeal: true,
      variants: [
        { name: 'Case Size', options: ['41mm Titanium', '45mm Titanium'] },
        { name: 'Band', options: ['Woven Charcoal', 'Alpine Slate'] },
      ],
      highlights: [
        'Sapphire crystal always-on OLED display',
        '50m water resistance for lap swimming',
        'Compatible with Android & iOS companion sync',
      ],
      createdAt: '2026-11-21T10:00:00.000Z',
      updatedAt: '2026-11-22T14:00:00.000Z',
    },
    {
      id: 'prod-7',
      sku: 'KA-GRC-515',
      title: 'Origin Roast Ethiopia Yirgacheffe Whole Bean',
      slug: 'origin-roast-ethiopia-yirgacheffe-whole-bean',
      description:
        'Washed high-altitude Ethiopian specialty coffee roasted weekly in small batches with tasting notes of bergamot, jasmine, and honey.',
      categoryId: 'cat-grocery',
      categoryName: 'Grocery & Pantry',
      categorySlug: 'grocery-pantry',
      sellerName: 'Kaori Provisions',
      price: 1899.0,
      compareAtPrice: 3798.0,
      stock: 64,
      imageUrl: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
      featured: false,
      flashDeal: true,
      variants: [
        { name: 'Grind', options: ['Whole Bean (350g)', 'Espresso Fine', 'Pour Over'] },
      ],
      highlights: [
        '100% single-origin washed heirloom varietals',
        'Roasted to order every Tuesday & Friday',
        'Compostable linen-lined kraft bag',
      ],
      createdAt: '2026-11-22T09:30:00.000Z',
      updatedAt: '2026-11-22T09:30:00.000Z',
    },
    {
      id: 'prod-8',
      sku: 'CH-DSK-219',
      title: 'Arc Anodized Aluminum Laptop Riser',
      slug: 'arc-anodized-aluminum-laptop-riser',
      description:
        'Single-piece CNC-bent matte aluminum desk stand designed for ergonomic eye-level posture and passive thermal airflow.',
      categoryId: 'cat-home',
      categoryName: 'Home & Kitchen',
      categorySlug: 'home-kitchen',
      sellerName: 'Crema & Hearth',
      price: 5499.0,
      compareAtPrice: 10998.0,
      stock: 19,
      imageUrl: '/src/assets/images/hero_modern_living_1795504130355.jpg',
      featured: false,
      flashDeal: true,
      variants: [
        { name: 'Finish', options: ['Anodized Charcoal', 'Raw Silver'] },
      ],
      highlights: [
        'Supports laptops up to 16 inches',
        'Silicone anti-slip cradle pads',
        'Rear cable pass-through channel',
      ],
      createdAt: '2026-11-23T08:00:00.000Z',
      updatedAt: '2026-11-23T08:00:00.000Z',
    },
    {
      id: 'prod-9',
      sku: 'KA-GRC-528',
      title: 'Verde Harvest No. 7 Extra Virgin Olive Oil',
      slug: 'verde-harvest-no7-extra-virgin-olive-oil',
      description:
        'Early-harvest cold-pressed extra virgin olive oil bottled in UV-protected dark glass for bright peppery finishing and everyday cooking.',
      categoryId: 'cat-grocery',
      categoryName: 'Grocery & Pantry',
      categorySlug: 'grocery-pantry',
      sellerName: 'Kaori Provisions',
      price: 2399.0,
      compareAtPrice: 4798.0,
      stock: 42,
      imageUrl: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
      featured: false,
      flashDeal: true,
      variants: [
        { name: 'Bottle', options: ['500ml Glass', '750ml Refill'] },
      ],
      highlights: [
        'Single-estate early October harvest',
        'Cold-extracted within 4 hours of picking',
        'High polyphenol count with citrus aroma',
      ],
      createdAt: '2026-11-23T09:00:00.000Z',
      updatedAt: '2026-11-23T09:00:00.000Z',
    },
    {
      id: 'prod-10',
      sku: 'AE-PHM-425',
      title: 'Aetherial Daily Nourish Magnesium Capsules',
      slug: 'aetherial-daily-nourish-magnesium-capsules',
      description:
        'Bioavailable magnesium glycinate and calming botanical blend packaged in a refillable matte ceramic-finish apothecary jar.',
      categoryId: 'cat-pharmacy',
      categoryName: 'Pharmacy & Wellness',
      categorySlug: 'pharmacy-wellness',
      sellerName: 'Aetherial Apothecary',
      price: 2999.0,
      compareAtPrice: null,
      stock: 31,
      imageUrl: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
      featured: true,
      flashDeal: false,
      variants: [
        { name: 'Count', options: ['60 Capsules', '120 Capsules'] },
      ],
      highlights: [
        'Gentle chelated magnesium for daily recovery',
        'Vegan, non-GMO, and gluten-free formula',
        'Bamboo-sealed matte apothecary jar',
      ],
      createdAt: '2026-11-23T10:00:00.000Z',
      updatedAt: '2026-11-23T10:00:00.000Z',
    },
    {
      id: 'prod-11',
      sku: 'UC-APP-318',
      title: 'Urban Craft Brushed Twill Field Shirt',
      slug: 'urban-craft-brushed-twill-field-shirt',
      description:
        'Midweight brushed cotton utility shirt designed for year-round layering with gusseted cuffs and reinforced collar stays.',
      categoryId: 'cat-fashion',
      categoryName: 'Apparel',
      categorySlug: 'apparel',
      sellerName: 'Urban Craft Studio',
      price: 7199.0,
      compareAtPrice: 14398.0,
      stock: 22,
      imageUrl: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
      featured: false,
      flashDeal: true,
      variants: [
        { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
      ],
      highlights: [
        '8.5oz brushed organic cotton twill',
        'Dual button-flap chest pockets',
        'Machine washable cold, hang dry',
      ],
      createdAt: '2026-11-23T11:00:00.000Z',
      updatedAt: '2026-11-23T11:00:00.000Z',
    },
    {
      id: 'prod-12',
      sku: 'SN-AUD-129',
      title: 'Sonora Acoustic Memory-Foam Cushion & Cable Kit',
      slug: 'sonora-acoustic-memory-foam-cushion-cable-kit',
      description:
        'Replacement acoustic lambskin-feel ear cushions paired with a braided OFC 3.5mm studio monitoring cable for Sonora Studio headphones.',
      categoryId: 'cat-electronics',
      categoryName: 'Electronics',
      categorySlug: 'electronics',
      sellerName: 'Sonora Acoustics',
      price: 3999.0,
      compareAtPrice: null,
      stock: 37,
      imageUrl: '/src/assets/images/prod_headphones_1795504131254.jpg',
      featured: false,
      flashDeal: false,
      variants: [
        { name: 'Color', options: ['Matte Charcoal', 'Slate Gray'] },
      ],
      highlights: [
        'Tool-free magnetic twist-lock earcup mount',
        '2.0m braided oxygen-free copper audio cable',
        'Zero-loss gold-plated 3.5mm connectors',
      ],
      createdAt: '2026-11-23T12:00:00.000Z',
      updatedAt: '2026-11-23T12:00:00.000Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1041',
      orderNumber: 'KM-1041',
      source: 'android',
      status: 'Confirmed',
      paymentMethod: 'Cash on Delivery',
      customer: {
        fullName: 'Maya Lin',
        email: 'maya.lin@example.com',
        phone: '+1 555-302-9914',
        address: '742 Evergreen Terrace, Apt 4B',
        city: 'Seattle',
        postalCode: '98101',
      },
      items: [
        {
          productId: 'prod-1',
          sku: 'SN-AUD-101',
          title: 'Sonora Studio ANC Wireless Headphones',
          sellerName: 'Sonora Acoustics',
          unitPrice: 15999.0,
          quantity: 1,
          selectedOptions: { Finish: 'Matte Charcoal' },
          imageUrl: '/src/assets/images/prod_headphones_1795504131254.jpg',
        },
      ],
      subtotal: 15999.0,
      shippingFee: 0,
      total: 15999.0,
      notes: 'Leave package with building concierge.',
      createdAt: '2026-11-22T14:25:00.000Z',
      updatedAt: '2026-11-22T15:10:00.000Z',
    },
    {
      id: 'ord-1042',
      orderNumber: 'KM-1042',
      source: 'web',
      status: 'Pending',
      paymentMethod: 'Card on Delivery',
      customer: {
        fullName: 'Daniel Okafor',
        email: 'daniel.o@example.com',
        phone: '+1 555-781-4402',
        address: '128 Market Street',
        city: 'Portland',
        postalCode: '97204',
      },
      items: [
        {
          productId: 'prod-5',
          sku: 'KA-GRC-502',
          title: 'Kaori Uji Ceremonial Matcha & Whisk Set',
          sellerName: 'Kaori Provisions',
          unitPrice: 3599.0,
          quantity: 1,
          selectedOptions: { Pack: '40g Tin + Bowl Set' },
          imageUrl: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
        },
        {
          productId: 'prod-7',
          sku: 'KA-GRC-515',
          title: 'Origin Roast Ethiopia Yirgacheffe Whole Bean',
          sellerName: 'Kaori Provisions',
          unitPrice: 1899.0,
          quantity: 1,
          selectedOptions: { Grind: 'Whole Bean (350g)' },
          imageUrl: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
        },
      ],
      subtotal: 5498.0,
      shippingFee: 199.0,
      total: 5697.0,
      notes: '',
      createdAt: '2026-11-23T09:12:00.000Z',
      updatedAt: '2026-11-23T09:12:00.000Z',
    },
    {
      id: 'ord-1043',
      orderNumber: 'KM-1043',
      source: 'web',
      status: 'Delivered',
      paymentMethod: 'Pay Online (Card)',
      customer: {
        fullName: 'Elena Rostova',
        email: 'elena.r@example.com',
        phone: '+1 555-640-1129',
        address: '890 Cedar Lane',
        city: 'San Francisco',
        postalCode: '94107',
      },
      items: [
        {
          productId: 'prod-2',
          sku: 'CH-ESP-204',
          title: 'Crema Uno Brushed Steel Espresso Machine',
          sellerName: 'Crema & Hearth',
          unitPrice: 37999.0,
          quantity: 1,
          selectedOptions: { Voltage: '120V North America' },
          imageUrl: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
        },
      ],
      subtotal: 37999.0,
      shippingFee: 0,
      total: 37999.0,
      notes: 'Signature required.',
      createdAt: '2026-11-18T11:40:00.000Z',
      updatedAt: '2026-11-21T17:05:00.000Z',
    },
  ];

  const reviews: ProductReview[] = [
    {
      id: 'rev-1',
      productId: 'prod-1',
      authorName: 'Maya Lin',
      rating: 5,
      title: 'Balanced studio sound and all-day comfort',
      comment:
        'Noise cancellation cuts out office chatter completely, and the replaceable memory-foam cushions stay comfortable through 6-hour flights.',
      verifiedPurchase: true,
      createdAt: '2026-11-23T08:30:00.000Z',
    },
    {
      id: 'rev-2',
      productId: 'prod-1',
      authorName: 'Liam Patel',
      rating: 4,
      title: 'Crisp highs and reliable multipoint Bluetooth',
      comment:
        'Switches smoothly between my laptop and phone. Battery easily lasts the full workweek between USB-C charges.',
      verifiedPurchase: true,
      createdAt: '2026-11-21T16:15:00.000Z',
    },
    {
      id: 'rev-3',
      productId: 'prod-2',
      authorName: 'Elena Rostova',
      rating: 5,
      title: 'Fast heat-up and consistent microfoam',
      comment:
        'PID temperature stability makes pulling back-to-back double shots effortless. Brushed steel housing feels rock solid on the counter.',
      verifiedPurchase: true,
      createdAt: '2026-11-22T11:20:00.000Z',
    },
    {
      id: 'rev-4',
      productId: 'prod-5',
      authorName: 'Daniel Okafor',
      rating: 5,
      title: 'Vibrant shade and smooth umami finish',
      comment:
        'Whisks into a fine crema with zero bitterness. Having the ceramic bowl and bamboo chasen included makes it ready out of the box.',
      verifiedPurchase: true,
      createdAt: '2026-11-23T14:05:00.000Z',
    },
  ];

  const pageSections: PageSection[] = [
    {
      id: 'sec-hero-1',
      section_key: 'hero_banner',
      title: 'Precision hardware for quiet, focused spaces.',
      subtitle: 'New Workspace & Audio Collection',
      description:
        'Curated wireless audio, anodized wearables, and countertop appliances shipped directly from verified brands.',
      button_text: 'Shop Electronics',
      button_link: '/catalog/electronics',
      image_url: '/src/assets/images/hero_modern_living_1795504130355.jpg',
      mobile_image_url:
        '/src/assets/images/hero_modern_living_1795504130355.jpg',
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sec-hero-2',
      section_key: 'hero_banner',
      title: 'Fresh provisions and restorative wellness staples.',
      subtitle: 'Daily Pantry & Apothecary',
      description:
        'Small-batch ceremonial matcha, cold-pressed oils, and pharmacist-formulated daily supplements.',
      button_text: 'Explore Pantry & Wellness',
      button_link: '/catalog/grocery-pantry',
      image_url: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
      mobile_image_url:
        '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
      display_order: 2,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sec-promo-strip',
      section_key: 'promo_strip',
      title: storeConfig.announcementText,
      subtitle: 'Store Announcement',
      description:
        'Top announcement banner displayed across all storefront pages.',
      button_text: 'Shop Deals',
      button_link: '/catalog/deals',
      image_url: '',
      mobile_image_url: '',
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sec-sale-header',
      section_key: 'sale_section',
      title: 'Sale UPTO 50% OFF',
      subtitle:
        'Limited-time markdowns up to 50% off on 8 selected items across the store.',
      description: 'Homepage flash deals showcase heading.',
      button_text: 'View all sale items',
      button_link: '/catalog/deals',
      image_url: '',
      mobile_image_url: '',
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sec-latest-header',
      section_key: 'latest_section',
      title: 'Latest Collection',
      subtitle:
        'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.',
      description: 'Homepage latest collection showcase heading.',
      button_text: 'Browse all products',
      button_link: '/catalog',
      image_url: '',
      mobile_image_url: '',
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sec-about-us',
      section_key: 'about_us',
      title: 'Curated everyday essentials built to last.',
      subtitle: 'About TechAiMart',
      description:
        'Every item in our catalog is vetted for material quality, transparent pricing, and fast fulfillment across India.',
      button_text: 'Contact Our Team',
      button_link: '/contact',
      image_url: '/src/assets/images/hero_modern_living_1795504130355.jpg',
      mobile_image_url: '',
      display_order: 1,
      is_active: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sec-footer-text',
      section_key: 'footer_text',
      title:
        '© 2024 Easily buy sites. All Rights Reserved. | Designed & Developed By TechAiMart',
      subtitle: 'TechAiMart',
      description: 'Bottom copyright bar and partner link.',
      button_text: 'TechAiMart',
      button_link: 'https://techaimart.com',
      image_url: '',
      mobile_image_url: '',
      display_order: 1,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  const mediaLibrary: MediaAsset[] = [
    {
      id: 'med-hero-1',
      file_name: 'hero_modern_living_1795504130355.jpg',
      file_url: '/src/assets/images/hero_modern_living_1795504130355.jpg',
      storage_type: 'local',
      alt_text: 'Modern workspace and audio collection hero banner',
      file_size: 184320,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-hero-2',
      file_name: 'hero_artisan_grocery_1795504131168.jpg',
      file_url: '/src/assets/images/hero_artisan_grocery_1795504131168.jpg',
      storage_type: 'local',
      alt_text: 'Artisan pantry and wellness hero banner',
      file_size: 176400,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-prod-1',
      file_name: 'prod_headphones_1795504131254.jpg',
      file_url: '/src/assets/images/prod_headphones_1795504131254.jpg',
      storage_type: 'local',
      alt_text: 'Studio ANC wireless headphones',
      file_size: 98400,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-prod-2',
      file_name: 'prod_espresso_maker_1795504132165.jpg',
      file_url: '/src/assets/images/prod_espresso_maker_1795504132165.jpg',
      storage_type: 'local',
      alt_text: 'Barista Pro compact espresso machine',
      file_size: 112000,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-prod-3',
      file_name: 'prod_cotton_jacket_1795504132077.jpg',
      file_url: '/src/assets/images/prod_cotton_jacket_1795504132077.jpg',
      storage_type: 'local',
      alt_text: 'Heavyweight organic cotton overshirt',
      file_size: 105200,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-prod-4',
      file_name: 'prod_vitamin_serum_1795504132602.jpg',
      file_url: '/src/assets/images/prod_vitamin_serum_1795504132602.jpg',
      storage_type: 'local',
      alt_text: 'Botanical vitamin C serum',
      file_size: 91200,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-prod-5',
      file_name: 'prod_matcha_set_1795504132558.jpg',
      file_url: '/src/assets/images/prod_matcha_set_1795504132558.jpg',
      storage_type: 'local',
      alt_text: 'Ceremonial Uji matcha and ceramic bowl set',
      file_size: 109400,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
    {
      id: 'med-prod-6',
      file_name: 'prod_smart_watch_1795504133818.jpg',
      file_url: '/src/assets/images/prod_smart_watch_1795504133818.jpg',
      storage_type: 'local',
      alt_text: 'Anodized titanium smartwatch',
      file_size: 101800,
      mime_type: 'image/jpeg',
      uploaded_at: now,
    },
  ];

  const navigationLinks: NavigationLink[] = [
    {
      id: 'nav-h-1',
      menu_location: 'header',
      label: 'Home',
      url: '/',
      display_order: 1,
      is_active: true,
    },
    {
      id: 'nav-h-2',
      menu_location: 'header',
      label: 'Deals',
      url: '/catalog/deals',
      display_order: 2,
      is_active: true,
    },
    {
      id: 'nav-h-3',
      menu_location: 'header',
      label: 'Track Order',
      url: '/track-order',
      display_order: 3,
      is_active: true,
    },
    {
      id: 'nav-h-4',
      menu_location: 'header',
      label: 'Contact Us',
      url: '/contact',
      display_order: 4,
      is_active: true,
    },
    {
      id: 'nav-f1-1',
      menu_location: 'footer_col_1',
      label: 'All Products',
      url: '/catalog',
      display_order: 1,
      is_active: true,
    },
    {
      id: 'nav-f1-2',
      menu_location: 'footer_col_1',
      label: 'All Categories',
      url: '/categories',
      display_order: 2,
      is_active: true,
    },
    {
      id: 'nav-f1-3',
      menu_location: 'footer_col_1',
      label: 'Flash Deals',
      url: '/catalog/deals',
      display_order: 3,
      is_active: true,
    },
    {
      id: 'nav-f1-4',
      menu_location: 'footer_col_1',
      label: 'Track an Order',
      url: '/track-order',
      display_order: 4,
      is_active: true,
    },
    {
      id: 'nav-f1-5',
      menu_location: 'footer_col_1',
      label: 'Contact Us',
      url: '/contact',
      display_order: 5,
      is_active: true,
    },
    {
      id: 'nav-f2-1',
      menu_location: 'footer_col_2',
      label: 'Admin Console (/admin)',
      url: '/admin',
      display_order: 1,
      is_active: true,
    },
    {
      id: 'nav-f2-2',
      menu_location: 'footer_col_2',
      label: 'REST API Health (/api/health)',
      url: '/api/health',
      display_order: 2,
      is_active: true,
    },
    {
      id: 'nav-f2-3',
      menu_location: 'footer_col_2',
      label: 'Store Config JSON',
      url: '/api/config',
      display_order: 3,
      is_active: true,
    },
  ];

  return {
    storeConfig,
    pageSections,
    mediaLibrary,
    navigationLinks,
    categories,
    products,
    orders,
    reviews,
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseState {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createSeedData();
    const initial: DatabaseState = {
      ...seeded,
      users: [],
      refunds: [],
      walletTransactions: [],
      contactMessages: [],
      admin: {
        passwordHash: null,
        apiKeyHash: null,
      },
    };
    saveDatabase(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!parsed.storeConfig || !Array.isArray(parsed.products)) {
      throw new Error('Invalid store database shape');
    }
    if (!Array.isArray(parsed.users)) {
      parsed.users = [];
    }
    if (!Array.isArray(parsed.reviews)) {
      parsed.reviews = createSeedData().reviews;
    }
    if (!Array.isArray(parsed.refunds)) {
      parsed.refunds = [];
    }
    if (!Array.isArray(parsed.walletTransactions)) {
      parsed.walletTransactions = [];
    }
    if (!Array.isArray(parsed.contactMessages)) {
      parsed.contactMessages = [];
    }
    if (!parsed.admin) {
      parsed.admin = { passwordHash: null, apiKeyHash: null };
    }
    if (typeof parsed.storeConfig.saleSectionTitle !== 'string') {
      parsed.storeConfig.saleSectionTitle = 'Sale UPTO 50% OFF';
    }
    if (typeof parsed.storeConfig.saleSectionSubtitle !== 'string') {
      parsed.storeConfig.saleSectionSubtitle =
        'Limited-time markdowns up to 50% off on 8 selected items across the store.';
    }
    if (typeof parsed.storeConfig.latestSectionTitle !== 'string') {
      parsed.storeConfig.latestSectionTitle = 'Latest Collection';
    }
    if (typeof parsed.storeConfig.latestSectionSubtitle !== 'string') {
      parsed.storeConfig.latestSectionSubtitle =
        'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.';
    }
    if (!Array.isArray(parsed.storeConfig.latestProductIds)) {
      parsed.storeConfig.latestProductIds = [...parsed.products]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 12)
        .map((p) => p.id);
    }
    let migratedDefaults = false;
    if (parsed.storeConfig.storeName === 'EcomTech') {
      parsed.storeConfig.storeName = 'TechAiMart';
      migratedDefaults = true;
    }
    if (parsed.storeConfig.logoText === 'EcomTech') {
      parsed.storeConfig.logoText = 'TechAiMart';
      migratedDefaults = true;
    }
    if (
      parsed.storeConfig.contactEmail === 'support@ecomtech.example' ||
      parsed.storeConfig.contactEmail === 'arifali@techaimart.com' ||
      parsed.storeConfig.contactEmail === 'arif.ali@techaimart.com'
    ) {
      parsed.storeConfig.contactEmail = 'support@techaimart.com';
      migratedDefaults = true;
    }
    if (parsed.storeConfig.contactPhone === '+1 (555) 239-8410') {
      parsed.storeConfig.contactPhone = '+91-786-1056-786';
      migratedDefaults = true;
    }
    if (
      parsed.storeConfig.supportAddress ===
      '410 Commerce Way, Suite 220, Portland, OR'
    ) {
      parsed.storeConfig.supportAddress =
        '26 Commerce Way, Colony ward art, India, OR';
      migratedDefaults = true;
    }
    const contactDefaults: Array<[keyof typeof parsed.storeConfig, string]> = [
      ['contactSectionTitle', 'Customer Support'],
      [
        'contactSectionSubtitle',
        'Direct channels for order assistance, warranty claims, and general inquiries.',
      ],
      ['contactEmailLabel', 'Email Support'],
      ['contactEmailNote', 'Typical reply within 1 business day.'],
      ['contactPhoneLabel', 'Phone Line'],
      ['contactPhoneNote', 'Speak directly with an order specialist.'],
      ['contactAddressLabel', 'Headquarters & Returns'],
      ['contactHoursLabel', 'Support Hours'],
      ['contactHoursValue', 'Mon – Fri · 9:00 AM – 6:00 PM IST'],
      ['contactHoursNote', 'Saturday inquiries answered first thing Monday.'],
      ['contactTrackPrompt', 'Checking a shipment status?'],
    ];
    for (const [key, defaultVal] of contactDefaults) {
      if (typeof parsed.storeConfig[key] !== 'string') {
        (parsed.storeConfig as unknown as Record<string, unknown>)[key] =
          defaultVal;
        migratedDefaults = true;
      }
    }
    if (!Array.isArray(parsed.pageSections)) {
      parsed.pageSections = createSeedData().pageSections;
    }
    if (!Array.isArray(parsed.mediaLibrary)) {
      parsed.mediaLibrary = createSeedData().mediaLibrary;
    }
    if (!Array.isArray(parsed.navigationLinks)) {
      parsed.navigationLinks = createSeedData().navigationLinks;
    }
    if (typeof parsed.storeConfig.logoUrl !== 'string') {
      parsed.storeConfig.logoUrl = '';
    }
    if (typeof parsed.storeConfig.faviconUrl !== 'string') {
      parsed.storeConfig.faviconUrl = '';
    }
    if (typeof parsed.storeConfig.secondaryColor !== 'string') {
      parsed.storeConfig.secondaryColor = '#0F172A';
    }
    if (typeof parsed.storeConfig.whatsappNumber !== 'string') {
      parsed.storeConfig.whatsappNumber = parsed.storeConfig.contactPhone || '';
    }
    if (typeof parsed.storeConfig.metaTitle !== 'string') {
      parsed.storeConfig.metaTitle = `${
        parsed.storeConfig.storeName || 'TechAiMart'
      } - Get Easily Product`;
    }
    if (typeof parsed.storeConfig.metaDescription !== 'string') {
      parsed.storeConfig.metaDescription =
        parsed.storeConfig.tagline ||
        'TechAiMart - Get Easily Product. Multi-purpose e-commerce storefront and admin panel.';
    }
    if (migratedDefaults) {
      saveDatabase(parsed);
    }
    return parsed;
  } catch {
    const seeded = createSeedData();
    const fallback: DatabaseState = {
      ...seeded,
      users: [],
      refunds: [],
      walletTransactions: [],
      contactMessages: [],
      admin: { passwordHash: null, apiKeyHash: null },
    };
    saveDatabase(fallback);
    return fallback;
  }
}

export function saveDatabase(state: DatabaseState): void {
  ensureDataDir();
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: expiresAt })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    if (decoded.role !== 'admin') return false;
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeCustomerUser(
  user: StoredCustomerUser
): CustomerUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    address: user.address,
    city: user.city,
    postalCode: user.postalCode,
    avatarUrl: typeof user.avatarUrl === 'string' ? user.avatarUrl : '',
    walletBalance:
      typeof user.walletBalance === 'number'
        ? Number(user.walletBalance.toFixed(2))
        : 0,
    favoriteIds: Array.isArray(user.favoriteIds)
      ? user.favoriteIds.filter((id): id is string => typeof id === 'string')
      : [],
    status: user.status === 'suspended' ? 'suspended' : 'active',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function createCustomerSessionToken(userId: string): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const payload = Buffer.from(
    JSON.stringify({ role: 'customer', sub: userId, exp: expiresAt })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifyCustomerSessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { role?: string; sub?: string; exp?: number };
    if (decoded.role !== 'customer' || !decoded.sub) return null;
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.sub;
  } catch {
    return null;
  }
}

export const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];
