import crypto from 'node:crypto';
import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import {
  createSeedData,
  loadDatabase,
  saveDatabase,
  type DatabaseState,
  type StoredCustomerUser,
} from './store.ts';
import type {
  Category,
  ContactMessage,
  HeroSlide,
  MediaAsset,
  MenuLocation,
  NavigationLink,
  Order,
  OrderItem,
  OrderStatus,
  PageSection,
  Product,
  ProductReview,
  ProductVariantGroup,
  PublicConfigPayload,
  RefundRequest,
  SiteSettings,
  StoreConfig,
  WalletTransaction,
} from '../src/shared/types.ts';

let mysqlPool: Pool | null = null;
let userFavoritesTableEnsured = false;

async function ensureUserFavoritesTable(pool: Pool): Promise<void> {
  if (userFavoritesTableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`user_favorites\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`user_id\` VARCHAR(64) NOT NULL,
      \`product_id\` VARCHAR(64) NOT NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uniq_user_favorite\` (\`user_id\`, \`product_id\`),
      KEY \`idx_user_favorites_user\` (\`user_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  userFavoritesTableEnsured = true;
}

export function isMysqlEnabled(): boolean {
  return Boolean(
    process.env.DB_HOST?.trim() &&
      process.env.DB_USER?.trim() &&
      process.env.DB_NAME?.trim()
  );
}

export function getPool(): Pool {
  if (!mysqlPool) {
    mysqlPool = mysql.createPool({
      host: process.env.DB_HOST?.trim(),
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER?.trim(),
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME?.trim(),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
    });
  }
  return mysqlPool;
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function storeConfigToSiteSettings(cfg: StoreConfig): SiteSettings {
  return {
    id: 1,
    site_name: cfg.storeName || 'TechAiMart',
    logo_text: cfg.logoText || cfg.storeName || 'TechAiMart',
    tagline: cfg.tagline || '',
    logo_url: cfg.logoUrl || '',
    favicon_url: cfg.faviconUrl || '',
    primary_color: cfg.accentColor || '#4338CA',
    secondary_color: cfg.secondaryColor || '#0F172A',
    support_email: cfg.contactEmail || '',
    support_phone: cfg.contactPhone || '',
    whatsapp_number: cfg.whatsappNumber || '',
    address: cfg.supportAddress || '',
    currency_code: cfg.currencyCode || 'INR',
    currency_symbol: cfg.currencySymbol || '₹',
    free_shipping_threshold: Number(cfg.freeShippingThreshold) || 0,
    announcement_text: cfg.announcementText || '',
    meta_title:
      cfg.metaTitle || `${cfg.storeName || 'TechAiMart'} - Get Easily Product`,
    meta_description: cfg.metaDescription || cfg.tagline || '',
  };
}

export function pageSectionsToHeroSlides(sections: PageSection[]): HeroSlide[] {
  return sections
    .filter((s) => s.section_key === 'hero_banner' && s.is_active)
    .sort((a, b) => a.display_order - b.display_order)
    .map((s) => {
      let targetCategory = 'all';
      if (s.button_link.startsWith('/catalog/')) {
        targetCategory = s.button_link.slice('/catalog/'.length).replace(/\/+$/, '') || 'all';
      }
      return {
        id: s.id,
        eyebrow: s.subtitle || '',
        title: s.title || '',
        subtitle: s.description || '',
        ctaLabel: s.button_text || 'Shop Now',
        targetCategory,
        imageUrl: s.image_url || '',
      };
    });
}

function mergeSiteSettingsAndSectionsIntoStoreConfig(
  base: StoreConfig,
  settings: SiteSettings,
  sections: PageSection[]
): StoreConfig {
  const heroSlides = pageSectionsToHeroSlides(sections);
  const promoSection = sections.find(
    (s) => s.section_key === 'promo_strip' && s.is_active
  );
  const saleSection = sections.find((s) => s.section_key === 'sale_section');
  const latestSection = sections.find((s) => s.section_key === 'latest_section');

  return {
    ...base,
    storeName: settings.site_name,
    logoText: settings.logo_text,
    tagline: settings.tagline,
    logoUrl: settings.logo_url,
    faviconUrl: settings.favicon_url,
    accentColor: settings.primary_color,
    secondaryColor: settings.secondary_color,
    currencyCode: settings.currency_code,
    currencySymbol: settings.currency_symbol,
    freeShippingThreshold: settings.free_shipping_threshold,
    announcementText: promoSection
      ? promoSection.title
      : settings.announcement_text,
    contactEmail: settings.support_email,
    contactPhone: settings.support_phone,
    whatsappNumber: settings.whatsapp_number,
    supportAddress: settings.address,
    metaTitle: settings.meta_title,
    metaDescription: settings.meta_description,
    saleSectionTitle: saleSection?.title || base.saleSectionTitle,
    saleSectionSubtitle: saleSection?.subtitle || base.saleSectionSubtitle,
    latestSectionTitle: latestSection?.title || base.latestSectionTitle,
    latestSectionSubtitle:
      latestSection?.subtitle || base.latestSectionSubtitle,
    heroSlides: heroSlides.length > 0 ? heroSlides : base.heroSlides,
  };
}

// ---------------------------------------------------------------------------
// Unified Async Repository (MySQL Pool when DB_HOST configured, else JSON store)
// ---------------------------------------------------------------------------

export async function getAllSiteData(): Promise<DatabaseState> {
  if (!isMysqlEnabled()) {
    return loadDatabase();
  }

  const pool = getPool();
  await ensureUserFavoritesTable(pool);
  const seeded = createSeedData();

  const [settingsRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM site_settings ORDER BY id ASC LIMIT 1'
  );
  const [sectionRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM page_sections ORDER BY display_order ASC, id ASC'
  );
  const [mediaRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM media_library ORDER BY uploaded_at DESC'
  );
  const [navRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM navigation_links ORDER BY menu_location ASC, display_order ASC'
  );
  const [catRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM categories ORDER BY display_order ASC, name ASC'
  );
  const [prodRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM products ORDER BY created_at DESC'
  );
  const [prodImgRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM product_images ORDER BY sort_order ASC, id ASC'
  );
  const [orderRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM orders ORDER BY created_at DESC'
  );
  const [orderItemRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM order_items ORDER BY id ASC'
  );
  const [userRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM users ORDER BY created_at DESC'
  );
  const [reviewRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM product_reviews ORDER BY created_at DESC'
  );
  const [refundRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM refund_requests ORDER BY created_at DESC'
  );
  const [walletRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM wallet_transactions ORDER BY created_at DESC'
  );
  const [contactRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM contact_messages ORDER BY created_at DESC'
  );
  const [adminCredRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM admin_credentials ORDER BY id ASC LIMIT 1'
  );
  const [favoriteRows] = await pool.query<RowDataPacket[]>(
    'SELECT user_id, product_id FROM user_favorites ORDER BY id ASC'
  );

  const sRow = settingsRows[0];
  const extra = sRow ? parseJsonField<Record<string, unknown>>(sRow.extra_json, {}) : {};

  const categories: Category[] = catRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description || ''),
    imageUrl: String(r.banner_url || r.icon_url || ''),
    icon_url: String(r.icon_url || ''),
    banner_url: String(r.banner_url || ''),
    displayOrder: Number(r.display_order) || 0,
    is_active: Boolean(r.is_active),
    createdAt: toIso(r.created_at),
  }));

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const imgsByProd = new Map<string, string[]>();
  for (const img of prodImgRows) {
    const pid = String(img.product_id);
    const list = imgsByProd.get(pid) || [];
    list.push(String(img.image_url));
    imgsByProd.set(pid, list);
  }

  const products: Product[] = prodRows.map((r) => {
    const pid = String(r.id);
    const cat = catMap.get(String(r.category_id));
    const mainImg = String(r.main_image_url || '');
    const gallery = imgsByProd.get(pid) || (mainImg ? [mainImg] : []);
    const hasDiscount =
      r.discount_price !== null &&
      r.discount_price !== undefined &&
      Number(r.discount_price) > 0 &&
      Number(r.discount_price) < Number(r.price);

    return {
      id: pid,
      sku: String(r.sku),
      title: String(r.name),
      slug: String(r.slug),
      description: String(r.full_description || r.short_description || ''),
      categoryId: String(r.category_id),
      categoryName: cat?.name || 'General',
      categorySlug: cat?.slug || 'all',
      sellerName: String(r.seller_name || ''),
      price: hasDiscount ? Number(r.discount_price) : Number(r.price),
      compareAtPrice: hasDiscount ? Number(r.price) : null,
      stock: Number(r.stock_quantity) || 0,
      imageUrl: mainImg || gallery[0] || '',
      images: gallery,
      featured: Boolean(r.is_featured),
      flashDeal: Boolean(r.is_flash_deal),
      highlights: parseJsonField<string[]>(r.highlights_json, []),
      variants: parseJsonField<ProductVariantGroup[]>(r.variants_json, []),
      createdAt: toIso(r.created_at),
      updatedAt: toIso(r.updated_at),
    };
  });

  const pageSections: PageSection[] = sectionRows.map((r) => ({
    id: String(r.id),
    section_key: String(r.section_key),
    title: String(r.title || ''),
    subtitle: String(r.subtitle || ''),
    description: String(r.description || ''),
    button_text: String(r.button_text || ''),
    button_link: String(r.button_link || ''),
    image_url: String(r.image_url || ''),
    mobile_image_url: String(r.mobile_image_url || ''),
    display_order: Number(r.display_order) || 0,
    is_active: Boolean(r.is_active),
    created_at: toIso(r.created_at),
    updated_at: toIso(r.updated_at),
  }));

  const mediaLibrary: MediaAsset[] = mediaRows.map((r) => ({
    id: String(r.id),
    file_name: String(r.file_name),
    file_url: String(r.file_url),
    storage_type: r.storage_type === 'cloud' ? 'cloud' : 'local',
    alt_text: String(r.alt_text || ''),
    file_size: Number(r.file_size) || 0,
    mime_type: String(r.mime_type || 'image/jpeg'),
    uploaded_at: toIso(r.uploaded_at),
  }));

  const navigationLinks: NavigationLink[] = navRows.map((r) => ({
    id: String(r.id),
    menu_location: (r.menu_location || 'header') as MenuLocation,
    label: String(r.label),
    url: String(r.url),
    display_order: Number(r.display_order) || 0,
    is_active: Boolean(r.is_active),
  }));

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of orderItemRows) {
    const oid = String(row.order_id);
    const list = itemsByOrder.get(oid) || [];
    list.push({
      productId: String(row.product_id || ''),
      sku: String(row.sku || ''),
      title: String(row.product_name),
      sellerName: String(row.seller_name || ''),
      unitPrice: Number(row.unit_price),
      quantity: Number(row.quantity),
      selectedOptions: parseJsonField<Record<string, string>>(
        row.selected_options_json,
        {}
      ),
      imageUrl: String(row.image_url || ''),
    });
    itemsByOrder.set(oid, list);
  }

  const orders: Order[] = orderRows.map((r) => ({
    id: String(r.id),
    orderNumber: String(r.order_number),
    userId: r.customer_id ? String(r.customer_id) : undefined,
    source: r.source === 'android' ? 'android' : 'web',
    status: String(r.order_status) as OrderStatus,
    paymentMethod: String(r.payment_method) as Order['paymentMethod'],
    customer: {
      fullName: String(r.customer_name),
      email: String(r.customer_email || ''),
      phone: String(r.customer_phone),
      address: String(r.shipping_address),
      city: String(r.city || ''),
      postalCode: String(r.postal_code || ''),
    },
    items: itemsByOrder.get(String(r.id)) || [],
    subtotal: Number(r.subtotal_amount),
    shippingFee: Number(r.shipping_fee),
    total: Number(r.total_amount),
    notes: String(r.notes || ''),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  }));

  const favoritesByUser = new Map<string, string[]>();
  for (const row of favoriteRows) {
    const uid = String(row.user_id);
    const pid = String(row.product_id);
    const list = favoritesByUser.get(uid) || [];
    if (!list.includes(pid)) list.push(pid);
    favoritesByUser.set(uid, list);
  }

  const users: StoredCustomerUser[] = userRows.map((r) => ({
    id: String(r.id),
    fullName: String(r.full_name),
    email: String(r.email),
    phone: String(r.phone || ''),
    address: String(r.address || ''),
    city: String(r.city || ''),
    postalCode: String(r.postal_code || ''),
    avatarUrl: String(r.avatar_url || ''),
    walletBalance: Number(r.wallet_balance) || 0,
    favoriteIds: favoritesByUser.get(String(r.id)) || [],
    status: r.status === 'suspended' ? 'suspended' : 'active',
    passwordHash: String(r.password_hash),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  }));

  const reviews: ProductReview[] = reviewRows.map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    userId: r.user_id ? String(r.user_id) : undefined,
    authorName: String(r.author_name),
    rating: Math.min(5, Math.max(1, Number(r.rating))) as 1 | 2 | 3 | 4 | 5,
    title: String(r.title),
    comment: String(r.comment),
    verifiedPurchase: Boolean(r.verified_purchase),
    createdAt: toIso(r.created_at),
  }));

  const refunds: RefundRequest[] = refundRows.map((r) => ({
    id: String(r.id),
    refundNumber: String(r.refund_number),
    userId: String(r.user_id),
    orderId: String(r.order_id),
    orderNumber: String(r.order_number),
    amount: Number(r.amount),
    reason: String(r.reason),
    destination:
      r.destination === 'Original Payment Method'
        ? 'Original Payment Method'
        : 'TechAiMart Wallet',
    status: String(r.status) as RefundRequest['status'],
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  }));

  const walletTransactions: WalletTransaction[] = walletRows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    type: r.type === 'debit' ? 'debit' : 'credit',
    amount: Number(r.amount),
    description: String(r.description),
    reference: r.reference ? String(r.reference) : undefined,
    createdAt: toIso(r.created_at),
  }));

  const contactMessages: ContactMessage[] = contactRows.map((r) => ({
    id: String(r.id),
    ticketNumber: String(r.ticket_number),
    fullName: String(r.full_name),
    email: String(r.email),
    subject: String(r.subject),
    orderNumber: r.order_number ? String(r.order_number) : undefined,
    message: String(r.message),
    createdAt: toIso(r.created_at),
  }));

  const siteSettings: SiteSettings = sRow
    ? {
        id: Number(sRow.id),
        site_name: String(sRow.site_name),
        logo_text: String(sRow.logo_text),
        tagline: String(sRow.tagline || ''),
        logo_url: String(sRow.logo_url || ''),
        favicon_url: String(sRow.favicon_url || ''),
        primary_color: String(sRow.primary_color || '#4338CA'),
        secondary_color: String(sRow.secondary_color || '#0F172A'),
        support_email: String(sRow.support_email || ''),
        support_phone: String(sRow.support_phone || ''),
        whatsapp_number: String(sRow.whatsapp_number || ''),
        address: String(sRow.address || ''),
        currency_code: String(sRow.currency_code || 'INR'),
        currency_symbol: String(sRow.currency_symbol || '₹'),
        free_shipping_threshold: Number(sRow.free_shipping_threshold) || 0,
        announcement_text: String(sRow.announcement_text || ''),
        meta_title: String(sRow.meta_title || ''),
        meta_description: String(sRow.meta_description || ''),
        updated_at: toIso(sRow.updated_at),
      }
    : storeConfigToSiteSettings(seeded.storeConfig);

  const baseConfig: StoreConfig = {
    ...seeded.storeConfig,
    ...(extra as Partial<StoreConfig>),
  };

  const storeConfig = mergeSiteSettingsAndSectionsIntoStoreConfig(
    baseConfig,
    siteSettings,
    pageSections.length > 0 ? pageSections : seeded.pageSections
  );

  const credRow = adminCredRows[0];
  return {
    storeConfig,
    pageSections: pageSections.length > 0 ? pageSections : seeded.pageSections,
    mediaLibrary: mediaLibrary.length > 0 ? mediaLibrary : seeded.mediaLibrary,
    navigationLinks:
      navigationLinks.length > 0 ? navigationLinks : seeded.navigationLinks,
    categories,
    products,
    orders,
    users,
    reviews,
    refunds,
    walletTransactions,
    contactMessages,
    admin: {
      passwordHash: credRow?.password_hash ? String(credRow.password_hash) : null,
      apiKeyHash: credRow?.api_key_hash ? String(credRow.api_key_hash) : null,
    },
  };
}

export async function getPublicConfig(): Promise<PublicConfigPayload> {
  const db = await getAllSiteData();
  const site_settings = storeConfigToSiteSettings(db.storeConfig);
  const activeSections = db.pageSections
    .filter((s) => s.is_active)
    .sort((a, b) => a.display_order - b.display_order);
  const activeLinks = db.navigationLinks
    .filter((l) => l.is_active)
    .sort((a, b) => a.display_order - b.display_order);
  const storeConfig = mergeSiteSettingsAndSectionsIntoStoreConfig(
    db.storeConfig,
    site_settings,
    db.pageSections
  );

  return {
    site_settings,
    navigation_links: activeLinks,
    page_sections: activeSections,
    storeConfig,
  };
}

export async function updateStoreAndSiteSettings(
  patch: Partial<StoreConfig> & Partial<SiteSettings>
): Promise<{ site_settings: SiteSettings; storeConfig: StoreConfig }> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const cfg = db.storeConfig;

    if (typeof patch.site_name === 'string' && patch.site_name.trim()) {
      cfg.storeName = patch.site_name.trim().slice(0, 60);
    } else if (typeof patch.storeName === 'string' && patch.storeName.trim()) {
      cfg.storeName = patch.storeName.trim().slice(0, 60);
    }

    if (typeof patch.logo_text === 'string' && patch.logo_text.trim()) {
      cfg.logoText = patch.logo_text.trim().slice(0, 40);
    } else if (typeof patch.logoText === 'string' && patch.logoText.trim()) {
      cfg.logoText = patch.logoText.trim().slice(0, 40);
    }

    if (typeof patch.tagline === 'string') cfg.tagline = patch.tagline.trim().slice(0, 220);
    if (typeof patch.logo_url === 'string') cfg.logoUrl = patch.logo_url.trim().slice(0, 512);
    else if (typeof patch.logoUrl === 'string') cfg.logoUrl = patch.logoUrl.trim().slice(0, 512);

    if (typeof patch.favicon_url === 'string') cfg.faviconUrl = patch.favicon_url.trim().slice(0, 512);
    else if (typeof patch.faviconUrl === 'string') cfg.faviconUrl = patch.faviconUrl.trim().slice(0, 512);

    if (typeof patch.primary_color === 'string') cfg.accentColor = patch.primary_color.trim();
    else if (typeof patch.accentColor === 'string') cfg.accentColor = patch.accentColor.trim();

    if (typeof patch.secondary_color === 'string') cfg.secondaryColor = patch.secondary_color.trim();
    else if (typeof patch.secondaryColor === 'string') cfg.secondaryColor = patch.secondaryColor.trim();

    if (typeof patch.currency_code === 'string' && patch.currency_code.trim()) {
      cfg.currencyCode = patch.currency_code.trim().toUpperCase().slice(0, 6);
    } else if (typeof patch.currencyCode === 'string' && patch.currencyCode.trim()) {
      cfg.currencyCode = patch.currencyCode.trim().toUpperCase().slice(0, 6);
    }

    if (typeof patch.currency_symbol === 'string' && patch.currency_symbol.trim()) {
      cfg.currencySymbol = patch.currency_symbol.trim().slice(0, 4);
    } else if (typeof patch.currencySymbol === 'string' && patch.currencySymbol.trim()) {
      cfg.currencySymbol = patch.currencySymbol.trim().slice(0, 4);
    }

    const thresholdVal =
      patch.free_shipping_threshold ?? patch.freeShippingThreshold;
    if (thresholdVal !== undefined && Number.isFinite(Number(thresholdVal))) {
      cfg.freeShippingThreshold = Math.max(0, Number(Number(thresholdVal).toFixed(2)));
    }

    if (typeof patch.announcement_text === 'string') {
      cfg.announcementText = patch.announcement_text.trim().slice(0, 220);
    } else if (typeof patch.announcementText === 'string') {
      cfg.announcementText = patch.announcementText.trim().slice(0, 220);
    }

    // Sync announcement text with promo_strip section
    if (
      typeof patch.announcement_text === 'string' ||
      typeof patch.announcementText === 'string'
    ) {
      const promo = db.pageSections.find((s) => s.section_key === 'promo_strip');
      if (promo) {
        promo.title = cfg.announcementText;
        promo.updated_at = new Date().toISOString();
      }
    }

    if (typeof patch.support_email === 'string') cfg.contactEmail = patch.support_email.trim().slice(0, 120);
    else if (typeof patch.contactEmail === 'string') cfg.contactEmail = patch.contactEmail.trim().slice(0, 120);

    if (typeof patch.support_phone === 'string') cfg.contactPhone = patch.support_phone.trim().slice(0, 40);
    else if (typeof patch.contactPhone === 'string') cfg.contactPhone = patch.contactPhone.trim().slice(0, 40);

    if (typeof patch.whatsapp_number === 'string') cfg.whatsappNumber = patch.whatsapp_number.trim().slice(0, 40);
    else if (typeof patch.whatsappNumber === 'string') cfg.whatsappNumber = patch.whatsappNumber.trim().slice(0, 40);

    if (typeof patch.address === 'string') cfg.supportAddress = patch.address.trim().slice(0, 220);
    else if (typeof patch.supportAddress === 'string') cfg.supportAddress = patch.supportAddress.trim().slice(0, 220);

    if (typeof patch.meta_title === 'string') cfg.metaTitle = patch.meta_title.trim().slice(0, 160);
    else if (typeof patch.metaTitle === 'string') cfg.metaTitle = patch.metaTitle.trim().slice(0, 160);

    if (typeof patch.meta_description === 'string') cfg.metaDescription = patch.meta_description.trim().slice(0, 320);
    else if (typeof patch.metaDescription === 'string') cfg.metaDescription = patch.metaDescription.trim().slice(0, 320);

    // ContactUs and curated section fields
    const passthroughKeys: Array<keyof StoreConfig> = [
      'contactSectionTitle',
      'contactSectionSubtitle',
      'contactEmailLabel',
      'contactEmailNote',
      'contactPhoneLabel',
      'contactPhoneNote',
      'contactAddressLabel',
      'contactHoursLabel',
      'contactHoursValue',
      'contactHoursNote',
      'contactTrackPrompt',
      'saleSectionTitle',
      'saleSectionSubtitle',
      'latestSectionTitle',
      'latestSectionSubtitle',
      'latestProductIds',
    ];
    for (const key of passthroughKeys) {
      if (patch[key] !== undefined) {
        (cfg as unknown as Record<string, unknown>)[key] = patch[key];
      }
    }

    saveDatabase(db);
    return {
      site_settings: storeConfigToSiteSettings(cfg),
      storeConfig: cfg,
    };
  }

  // MySQL path
  const current = await getAllSiteData();
  const cfg = { ...current.storeConfig };
  const nextSettings = storeConfigToSiteSettings(cfg);

  if (typeof patch.site_name === 'string' && patch.site_name.trim()) nextSettings.site_name = patch.site_name.trim().slice(0, 80);
  else if (typeof patch.storeName === 'string' && patch.storeName.trim()) nextSettings.site_name = patch.storeName.trim().slice(0, 80);

  if (typeof patch.logo_text === 'string' && patch.logo_text.trim()) nextSettings.logo_text = patch.logo_text.trim().slice(0, 60);
  else if (typeof patch.logoText === 'string' && patch.logoText.trim()) nextSettings.logo_text = patch.logoText.trim().slice(0, 60);

  if (typeof patch.tagline === 'string') nextSettings.tagline = patch.tagline.trim().slice(0, 255);
  if (typeof patch.logo_url === 'string') nextSettings.logo_url = patch.logo_url.trim().slice(0, 512);
  else if (typeof patch.logoUrl === 'string') nextSettings.logo_url = patch.logoUrl.trim().slice(0, 512);

  if (typeof patch.favicon_url === 'string') nextSettings.favicon_url = patch.favicon_url.trim().slice(0, 512);
  else if (typeof patch.faviconUrl === 'string') nextSettings.favicon_url = patch.faviconUrl.trim().slice(0, 512);

  if (typeof patch.primary_color === 'string') nextSettings.primary_color = patch.primary_color.trim().slice(0, 16);
  else if (typeof patch.accentColor === 'string') nextSettings.primary_color = patch.accentColor.trim().slice(0, 16);

  if (typeof patch.secondary_color === 'string') nextSettings.secondary_color = patch.secondary_color.trim().slice(0, 16);
  else if (typeof patch.secondaryColor === 'string') nextSettings.secondary_color = patch.secondaryColor.trim().slice(0, 16);

  if (typeof patch.support_email === 'string') nextSettings.support_email = patch.support_email.trim().slice(0, 140);
  else if (typeof patch.contactEmail === 'string') nextSettings.support_email = patch.contactEmail.trim().slice(0, 140);

  if (typeof patch.support_phone === 'string') nextSettings.support_phone = patch.support_phone.trim().slice(0, 40);
  else if (typeof patch.contactPhone === 'string') nextSettings.support_phone = patch.contactPhone.trim().slice(0, 40);

  if (typeof patch.whatsapp_number === 'string') nextSettings.whatsapp_number = patch.whatsapp_number.trim().slice(0, 40);
  else if (typeof patch.whatsappNumber === 'string') nextSettings.whatsapp_number = patch.whatsappNumber.trim().slice(0, 40);

  if (typeof patch.address === 'string') nextSettings.address = patch.address.trim().slice(0, 255);
  else if (typeof patch.supportAddress === 'string') nextSettings.address = patch.supportAddress.trim().slice(0, 255);

  if (typeof patch.currency_code === 'string' && patch.currency_code.trim()) nextSettings.currency_code = patch.currency_code.trim().toUpperCase().slice(0, 10);
  else if (typeof patch.currencyCode === 'string' && patch.currencyCode.trim()) nextSettings.currency_code = patch.currencyCode.trim().toUpperCase().slice(0, 10);

  if (typeof patch.currency_symbol === 'string' && patch.currency_symbol.trim()) nextSettings.currency_symbol = patch.currency_symbol.trim().slice(0, 10);
  else if (typeof patch.currencySymbol === 'string' && patch.currencySymbol.trim()) nextSettings.currency_symbol = patch.currencySymbol.trim().slice(0, 10);

  const thresholdVal = patch.free_shipping_threshold ?? patch.freeShippingThreshold;
  if (thresholdVal !== undefined && Number.isFinite(Number(thresholdVal))) {
    nextSettings.free_shipping_threshold = Math.max(0, Number(Number(thresholdVal).toFixed(2)));
  }

  if (typeof patch.announcement_text === 'string') nextSettings.announcement_text = patch.announcement_text.trim().slice(0, 255);
  else if (typeof patch.announcementText === 'string') nextSettings.announcement_text = patch.announcementText.trim().slice(0, 255);

  if (typeof patch.meta_title === 'string') nextSettings.meta_title = patch.meta_title.trim().slice(0, 160);
  else if (typeof patch.metaTitle === 'string') nextSettings.meta_title = patch.metaTitle.trim().slice(0, 160);

  if (typeof patch.meta_description === 'string') nextSettings.meta_description = patch.meta_description.trim().slice(0, 320);
  else if (typeof patch.metaDescription === 'string') nextSettings.meta_description = patch.metaDescription.trim().slice(0, 320);

  const extraPatch: Record<string, unknown> = {
    contactSectionTitle: patch.contactSectionTitle ?? cfg.contactSectionTitle,
    contactSectionSubtitle: patch.contactSectionSubtitle ?? cfg.contactSectionSubtitle,
    contactEmailLabel: patch.contactEmailLabel ?? cfg.contactEmailLabel,
    contactEmailNote: patch.contactEmailNote ?? cfg.contactEmailNote,
    contactPhoneLabel: patch.contactPhoneLabel ?? cfg.contactPhoneLabel,
    contactPhoneNote: patch.contactPhoneNote ?? cfg.contactPhoneNote,
    contactAddressLabel: patch.contactAddressLabel ?? cfg.contactAddressLabel,
    contactHoursLabel: patch.contactHoursLabel ?? cfg.contactHoursLabel,
    contactHoursValue: patch.contactHoursValue ?? cfg.contactHoursValue,
    contactHoursNote: patch.contactHoursNote ?? cfg.contactHoursNote,
    contactTrackPrompt: patch.contactTrackPrompt ?? cfg.contactTrackPrompt,
    saleSectionTitle: patch.saleSectionTitle ?? cfg.saleSectionTitle,
    saleSectionSubtitle: patch.saleSectionSubtitle ?? cfg.saleSectionSubtitle,
    latestSectionTitle: patch.latestSectionTitle ?? cfg.latestSectionTitle,
    latestSectionSubtitle: patch.latestSectionSubtitle ?? cfg.latestSectionSubtitle,
    latestProductIds: patch.latestProductIds ?? cfg.latestProductIds,
    spotlights: cfg.spotlights,
  };

  const pool = getPool();
  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM site_settings ORDER BY id ASC LIMIT 1'
  );
  if (existing.length > 0) {
    await pool.query(
      `UPDATE site_settings SET
        site_name=?, logo_text=?, tagline=?, logo_url=?, favicon_url=?,
        primary_color=?, secondary_color=?, support_email=?, support_phone=?,
        whatsapp_number=?, address=?, currency_code=?, currency_symbol=?,
        free_shipping_threshold=?, announcement_text=?, meta_title=?,
        meta_description=?, extra_json=?
      WHERE id=?`,
      [
        nextSettings.site_name,
        nextSettings.logo_text,
        nextSettings.tagline,
        nextSettings.logo_url,
        nextSettings.favicon_url,
        nextSettings.primary_color,
        nextSettings.secondary_color,
        nextSettings.support_email,
        nextSettings.support_phone,
        nextSettings.whatsapp_number,
        nextSettings.address,
        nextSettings.currency_code,
        nextSettings.currency_symbol,
        nextSettings.free_shipping_threshold,
        nextSettings.announcement_text,
        nextSettings.meta_title,
        nextSettings.meta_description,
        JSON.stringify(extraPatch),
        existing[0].id,
      ]
    );
  } else {
    await pool.query(
      `INSERT INTO site_settings (
        site_name, logo_text, tagline, logo_url, favicon_url,
        primary_color, secondary_color, support_email, support_phone,
        whatsapp_number, address, currency_code, currency_symbol,
        free_shipping_threshold, announcement_text, meta_title,
        meta_description, extra_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nextSettings.site_name,
        nextSettings.logo_text,
        nextSettings.tagline,
        nextSettings.logo_url,
        nextSettings.favicon_url,
        nextSettings.primary_color,
        nextSettings.secondary_color,
        nextSettings.support_email,
        nextSettings.support_phone,
        nextSettings.whatsapp_number,
        nextSettings.address,
        nextSettings.currency_code,
        nextSettings.currency_symbol,
        nextSettings.free_shipping_threshold,
        nextSettings.announcement_text,
        nextSettings.meta_title,
        nextSettings.meta_description,
        JSON.stringify(extraPatch),
      ]
    );
  }

  if (
    typeof patch.announcement_text === 'string' ||
    typeof patch.announcementText === 'string'
  ) {
    await pool.query(
      'UPDATE page_sections SET title = ? WHERE section_key = ?',
      [nextSettings.announcement_text, 'promo_strip']
    );
  }

  const updated = await getAllSiteData();
  return {
    site_settings: storeConfigToSiteSettings(updated.storeConfig),
    storeConfig: updated.storeConfig,
  };
}

// ---------------------------------------------------------------------------
// Media Library CRUD
// ---------------------------------------------------------------------------

export async function addMediaAsset(asset: MediaAsset): Promise<MediaAsset> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    db.mediaLibrary.unshift(asset);
    saveDatabase(db);
    return asset;
  }

  const pool = getPool();
  await pool.query(
    `INSERT INTO media_library (id, file_name, file_url, storage_type, alt_text, file_size, mime_type)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      asset.id,
      asset.file_name,
      asset.file_url,
      asset.storage_type,
      asset.alt_text,
      asset.file_size,
      asset.mime_type,
    ]
  );
  return asset;
}

export async function updateMediaAsset(
  id: string,
  altText: string
): Promise<MediaAsset | null> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const target = db.mediaLibrary.find((m) => m.id === id);
    if (!target) return null;
    target.alt_text = altText.slice(0, 200);
    saveDatabase(db);
    return target;
  }

  const pool = getPool();
  await pool.query('UPDATE media_library SET alt_text = ? WHERE id = ?', [
    altText.slice(0, 200),
    id,
  ]);
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM media_library WHERE id = ? LIMIT 1',
    [id]
  );
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    id: String(r.id),
    file_name: String(r.file_name),
    file_url: String(r.file_url),
    storage_type: r.storage_type === 'cloud' ? 'cloud' : 'local',
    alt_text: String(r.alt_text || ''),
    file_size: Number(r.file_size) || 0,
    mime_type: String(r.mime_type || 'image/jpeg'),
    uploaded_at: toIso(r.uploaded_at),
  };
}

export async function deleteMediaAsset(id: string): Promise<MediaAsset | null> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const idx = db.mediaLibrary.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    const [removed] = db.mediaLibrary.splice(idx, 1);
    saveDatabase(db);
    return removed;
  }

  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM media_library WHERE id = ? LIMIT 1',
    [id]
  );
  if (rows.length === 0) return null;
  const r = rows[0];
  await pool.query('DELETE FROM media_library WHERE id = ?', [id]);
  return {
    id: String(r.id),
    file_name: String(r.file_name),
    file_url: String(r.file_url),
    storage_type: r.storage_type === 'cloud' ? 'cloud' : 'local',
    alt_text: String(r.alt_text || ''),
    file_size: Number(r.file_size) || 0,
    mime_type: String(r.mime_type || 'image/jpeg'),
    uploaded_at: toIso(r.uploaded_at),
  };
}

// ---------------------------------------------------------------------------
// Page Sections CRUD
// ---------------------------------------------------------------------------

export async function createPageSection(
  input: Omit<PageSection, 'id' | 'created_at' | 'updated_at'>
): Promise<PageSection> {
  const now = new Date().toISOString();
  const section: PageSection = {
    id: `sec-${crypto.randomUUID().slice(0, 10)}`,
    section_key: input.section_key,
    title: input.title,
    subtitle: input.subtitle,
    description: input.description,
    button_text: input.button_text,
    button_link: input.button_link,
    image_url: input.image_url,
    mobile_image_url: input.mobile_image_url,
    display_order: input.display_order,
    is_active: input.is_active,
    created_at: now,
    updated_at: now,
  };

  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    db.pageSections.push(section);
    db.storeConfig.heroSlides = pageSectionsToHeroSlides(db.pageSections);
    saveDatabase(db);
    return section;
  }

  const pool = getPool();
  await pool.query(
    `INSERT INTO page_sections (
      id, section_key, title, subtitle, description, button_text,
      button_link, image_url, mobile_image_url, display_order, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      section.id,
      section.section_key,
      section.title,
      section.subtitle,
      section.description,
      section.button_text,
      section.button_link,
      section.image_url,
      section.mobile_image_url,
      section.display_order,
      section.is_active ? 1 : 0,
    ]
  );
  return section;
}

export async function updatePageSection(
  id: string,
  patch: Partial<PageSection>
): Promise<PageSection | null> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const target = db.pageSections.find((s) => s.id === id);
    if (!target) return null;
    if (typeof patch.section_key === 'string') target.section_key = patch.section_key.trim().slice(0, 64);
    if (typeof patch.title === 'string') target.title = patch.title.trim().slice(0, 200);
    if (typeof patch.subtitle === 'string') target.subtitle = patch.subtitle.trim().slice(0, 255);
    if (typeof patch.description === 'string') target.description = patch.description.trim().slice(0, 2000);
    if (typeof patch.button_text === 'string') target.button_text = patch.button_text.trim().slice(0, 80);
    if (typeof patch.button_link === 'string') target.button_link = patch.button_link.trim().slice(0, 255);
    if (typeof patch.image_url === 'string') target.image_url = patch.image_url.trim().slice(0, 512);
    if (typeof patch.mobile_image_url === 'string') target.mobile_image_url = patch.mobile_image_url.trim().slice(0, 512);
    if (typeof patch.display_order === 'number' && Number.isFinite(patch.display_order)) {
      target.display_order = patch.display_order;
    }
    if (typeof patch.is_active === 'boolean') target.is_active = patch.is_active;
    target.updated_at = new Date().toISOString();

    if (target.section_key === 'promo_strip') {
      db.storeConfig.announcementText = target.title;
    }
    if (target.section_key === 'sale_section') {
      db.storeConfig.saleSectionTitle = target.title;
      db.storeConfig.saleSectionSubtitle = target.subtitle;
    }
    if (target.section_key === 'latest_section') {
      db.storeConfig.latestSectionTitle = target.title;
      db.storeConfig.latestSectionSubtitle = target.subtitle;
    }
    db.storeConfig.heroSlides = pageSectionsToHeroSlides(db.pageSections);
    saveDatabase(db);
    return target;
  }

  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM page_sections WHERE id = ? LIMIT 1',
    [id]
  );
  if (rows.length === 0) return null;
  const current = rows[0];
  const next = {
    section_key:
      typeof patch.section_key === 'string'
        ? patch.section_key.trim().slice(0, 64)
        : String(current.section_key),
    title:
      typeof patch.title === 'string'
        ? patch.title.trim().slice(0, 200)
        : String(current.title || ''),
    subtitle:
      typeof patch.subtitle === 'string'
        ? patch.subtitle.trim().slice(0, 255)
        : String(current.subtitle || ''),
    description:
      typeof patch.description === 'string'
        ? patch.description.trim().slice(0, 2000)
        : String(current.description || ''),
    button_text:
      typeof patch.button_text === 'string'
        ? patch.button_text.trim().slice(0, 80)
        : String(current.button_text || ''),
    button_link:
      typeof patch.button_link === 'string'
        ? patch.button_link.trim().slice(0, 255)
        : String(current.button_link || ''),
    image_url:
      typeof patch.image_url === 'string'
        ? patch.image_url.trim().slice(0, 512)
        : String(current.image_url || ''),
    mobile_image_url:
      typeof patch.mobile_image_url === 'string'
        ? patch.mobile_image_url.trim().slice(0, 512)
        : String(current.mobile_image_url || ''),
    display_order:
      typeof patch.display_order === 'number' &&
      Number.isFinite(patch.display_order)
        ? patch.display_order
        : Number(current.display_order) || 0,
    is_active:
      typeof patch.is_active === 'boolean'
        ? patch.is_active
        : Boolean(current.is_active),
  };

  await pool.query(
    `UPDATE page_sections SET
      section_key=?, title=?, subtitle=?, description=?, button_text=?,
      button_link=?, image_url=?, mobile_image_url=?, display_order=?, is_active=?
     WHERE id=?`,
    [
      next.section_key,
      next.title,
      next.subtitle,
      next.description,
      next.button_text,
      next.button_link,
      next.image_url,
      next.mobile_image_url,
      next.display_order,
      next.is_active ? 1 : 0,
      id,
    ]
  );

  if (next.section_key === 'promo_strip') {
    await pool.query('UPDATE site_settings SET announcement_text = ?', [
      next.title,
    ]);
  }

  return {
    id,
    ...next,
    created_at: toIso(current.created_at),
    updated_at: new Date().toISOString(),
  };
}

export async function deletePageSection(id: string): Promise<boolean> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const idx = db.pageSections.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    db.pageSections.splice(idx, 1);
    db.storeConfig.heroSlides = pageSectionsToHeroSlides(db.pageSections);
    saveDatabase(db);
    return true;
  }

  const pool = getPool();
  const [res] = await pool.query('DELETE FROM page_sections WHERE id = ?', [id]);
  const info = res as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// Navigation Links CRUD
// ---------------------------------------------------------------------------

export async function createNavigationLink(
  input: Omit<NavigationLink, 'id'>
): Promise<NavigationLink> {
  const link: NavigationLink = {
    id: `nav-${crypto.randomUUID().slice(0, 10)}`,
    menu_location: input.menu_location,
    label: input.label,
    url: input.url,
    display_order: input.display_order,
    is_active: input.is_active,
  };

  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    db.navigationLinks.push(link);
    saveDatabase(db);
    return link;
  }

  const pool = getPool();
  await pool.query(
    `INSERT INTO navigation_links (id, menu_location, label, url, display_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      link.id,
      link.menu_location,
      link.label,
      link.url,
      link.display_order,
      link.is_active ? 1 : 0,
    ]
  );
  return link;
}

export async function updateNavigationLink(
  id: string,
  patch: Partial<NavigationLink>
): Promise<NavigationLink | null> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const target = db.navigationLinks.find((l) => l.id === id);
    if (!target) return null;
    if (
      patch.menu_location === 'header' ||
      patch.menu_location === 'footer_col_1' ||
      patch.menu_location === 'footer_col_2'
    ) {
      target.menu_location = patch.menu_location;
    }
    if (typeof patch.label === 'string' && patch.label.trim()) {
      target.label = patch.label.trim().slice(0, 80);
    }
    if (typeof patch.url === 'string' && patch.url.trim()) {
      target.url = patch.url.trim().slice(0, 255);
    }
    if (
      typeof patch.display_order === 'number' &&
      Number.isFinite(patch.display_order)
    ) {
      target.display_order = patch.display_order;
    }
    if (typeof patch.is_active === 'boolean') {
      target.is_active = patch.is_active;
    }
    saveDatabase(db);
    return target;
  }

  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM navigation_links WHERE id = ? LIMIT 1',
    [id]
  );
  if (rows.length === 0) return null;
  const cur = rows[0];
  const next: NavigationLink = {
    id,
    menu_location:
      patch.menu_location === 'header' ||
      patch.menu_location === 'footer_col_1' ||
      patch.menu_location === 'footer_col_2'
        ? patch.menu_location
        : (cur.menu_location as MenuLocation),
    label:
      typeof patch.label === 'string' && patch.label.trim()
        ? patch.label.trim().slice(0, 80)
        : String(cur.label),
    url:
      typeof patch.url === 'string' && patch.url.trim()
        ? patch.url.trim().slice(0, 255)
        : String(cur.url),
    display_order:
      typeof patch.display_order === 'number' &&
      Number.isFinite(patch.display_order)
        ? patch.display_order
        : Number(cur.display_order) || 0,
    is_active:
      typeof patch.is_active === 'boolean'
        ? patch.is_active
        : Boolean(cur.is_active),
  };

  await pool.query(
    `UPDATE navigation_links SET menu_location=?, label=?, url=?, display_order=?, is_active=?
     WHERE id=?`,
    [
      next.menu_location,
      next.label,
      next.url,
      next.display_order,
      next.is_active ? 1 : 0,
      id,
    ]
  );
  return next;
}

export async function deleteNavigationLink(id: string): Promise<boolean> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    const idx = db.navigationLinks.findIndex((l) => l.id === id);
    if (idx === -1) return false;
    db.navigationLinks.splice(idx, 1);
    saveDatabase(db);
    return true;
  }

  const pool = getPool();
  const [res] = await pool.query('DELETE FROM navigation_links WHERE id = ?', [
    id,
  ]);
  const info = res as { affectedRows?: number };
  return (info.affectedRows ?? 0) > 0;
}

// ---------------------------------------------------------------------------
// MySQL Persistence Helpers for Categories, Products, Orders, Users & Misc
// ---------------------------------------------------------------------------

export async function syncStateToMysqlAfterMutation(
  mutator: (db: DatabaseState) => void | Promise<void>
): Promise<DatabaseState> {
  if (!isMysqlEnabled()) {
    const db = loadDatabase();
    await mutator(db);
    saveDatabase(db);
    return db;
  }

  const db = await getAllSiteData();
  await mutator(db);
  await persistFullSnapshotToMysql(db);
  return db;
}

async function persistFullSnapshotToMysql(db: DatabaseState): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Categories upsert
    const catIds: string[] = [];
    for (const c of db.categories) {
      catIds.push(c.id);
      await conn.query(
        `INSERT INTO categories (id, name, slug, icon_url, banner_url, description, display_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name=VALUES(name), slug=VALUES(slug), icon_url=VALUES(icon_url),
           banner_url=VALUES(banner_url), description=VALUES(description),
           display_order=VALUES(display_order), is_active=VALUES(is_active)`,
        [
          c.id,
          c.name,
          c.slug,
          c.icon_url || c.imageUrl || '',
          c.banner_url || c.imageUrl || '',
          c.description || '',
          c.displayOrder || 0,
          c.is_active === false ? 0 : 1,
        ]
      );
    }

    // Products + Product Images upsert
    const prodIds: string[] = [];
    for (const p of db.products) {
      prodIds.push(p.id);
      const hasCompare = p.compareAtPrice && p.compareAtPrice > p.price;
      const basePrice = hasCompare ? p.compareAtPrice! : p.price;
      const discountPrice = hasCompare ? p.price : null;
      await conn.query(
        `INSERT INTO products (
           id, category_id, name, slug, short_description, full_description,
           price, discount_price, stock_quantity, sku, seller_name, main_image_url,
           is_featured, is_flash_deal, is_active, highlights_json, variants_json
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
         ON DUPLICATE KEY UPDATE
           category_id=VALUES(category_id), name=VALUES(name), slug=VALUES(slug),
           short_description=VALUES(short_description), full_description=VALUES(full_description),
           price=VALUES(price), discount_price=VALUES(discount_price),
           stock_quantity=VALUES(stock_quantity), sku=VALUES(sku),
           seller_name=VALUES(seller_name), main_image_url=VALUES(main_image_url),
           is_featured=VALUES(is_featured), is_flash_deal=VALUES(is_flash_deal),
           highlights_json=VALUES(highlights_json), variants_json=VALUES(variants_json)`,
        [
          p.id,
          p.categoryId,
          p.title,
          p.slug,
          p.description.slice(0, 300),
          p.description,
          basePrice,
          discountPrice,
          p.stock,
          p.sku,
          p.sellerName,
          p.imageUrl,
          p.featured ? 1 : 0,
          p.flashDeal ? 1 : 0,
          JSON.stringify(p.highlights || []),
          JSON.stringify(p.variants || []),
        ]
      );

      await conn.query('DELETE FROM product_images WHERE product_id = ?', [p.id]);
      const gallery =
        Array.isArray(p.images) && p.images.length > 0
          ? p.images
          : p.imageUrl
            ? [p.imageUrl]
            : [];
      for (let i = 0; i < gallery.length; i++) {
        await conn.query(
          `INSERT INTO product_images (id, product_id, image_url, alt_text, sort_order)
           VALUES (?, ?, ?, ?, ?)`,
          [`pimg-${p.id}-${i + 1}`, p.id, gallery[i], p.title, i + 1]
        );
      }
    }

    if (prodIds.length > 0) {
      await conn.query(
        `DELETE FROM products WHERE id NOT IN (${prodIds.map(() => '?').join(',')})`,
        prodIds
      );
    } else {
      await conn.query('DELETE FROM products');
    }

    if (catIds.length > 0) {
      await conn.query(
        `DELETE FROM categories WHERE id NOT IN (${catIds.map(() => '?').join(',')})`,
        catIds
      );
    }

    // Users upsert
    const userIds: string[] = [];
    for (const u of db.users) {
      userIds.push(u.id);
      await conn.query(
        `INSERT INTO users (
           id, full_name, email, password_hash, phone, address, city, postal_code,
           avatar_url, wallet_balance, role, status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'customer', ?)
         ON DUPLICATE KEY UPDATE
           full_name=VALUES(full_name), password_hash=VALUES(password_hash),
           phone=VALUES(phone), address=VALUES(address), city=VALUES(city),
           postal_code=VALUES(postal_code), avatar_url=VALUES(avatar_url),
           wallet_balance=VALUES(wallet_balance), status=VALUES(status)`,
        [
          u.id,
          u.fullName,
          u.email,
          u.passwordHash,
          u.phone || '',
          u.address || '',
          u.city || '',
          u.postalCode || '',
          u.avatarUrl || '',
          u.walletBalance || 0,
          u.status === 'suspended' ? 'suspended' : 'active',
        ]
      );
    }
    if (userIds.length > 0) {
      await conn.query(
        `DELETE FROM users WHERE role='customer' AND id NOT IN (${userIds.map(() => '?').join(',')})`,
        userIds
      );
    } else {
      await conn.query("DELETE FROM users WHERE role='customer'");
    }

    // Sync user_favorites per customer
    for (const u of db.users) {
      const favIds = Array.isArray(u.favoriteIds)
        ? Array.from(new Set(u.favoriteIds.filter((id) => typeof id === 'string' && id.trim())))
        : [];
      for (const pid of favIds) {
        await conn.query(
          'INSERT IGNORE INTO user_favorites (user_id, product_id) VALUES (?, ?)',
          [u.id, pid]
        );
      }
      if (favIds.length > 0) {
        await conn.query(
          `DELETE FROM user_favorites WHERE user_id = ? AND product_id NOT IN (${favIds.map(() => '?').join(',')})`,
          [u.id, ...favIds]
        );
      } else {
        await conn.query('DELETE FROM user_favorites WHERE user_id = ?', [u.id]);
      }
    }

    // Orders & Order Items upsert
    for (const ord of db.orders) {
      await conn.query(
        `INSERT INTO orders (
           id, order_number, customer_id, customer_name, customer_email, customer_phone,
           shipping_address, city, postal_code, source, subtotal_amount, shipping_fee,
           total_amount, payment_method, payment_status, order_status, notes
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
         ON DUPLICATE KEY UPDATE
           order_status=VALUES(order_status), total_amount=VALUES(total_amount)`,
        [
          ord.id,
          ord.orderNumber,
          ord.userId || null,
          ord.customer.fullName,
          ord.customer.email || '',
          ord.customer.phone,
          ord.customer.address,
          ord.customer.city || '',
          ord.customer.postalCode || '',
          ord.source,
          ord.subtotal,
          ord.shippingFee,
          ord.total,
          ord.paymentMethod,
          ord.status,
          ord.notes || '',
        ]
      );

      const [existingItems] = await conn.query<RowDataPacket[]>(
        'SELECT COUNT(*) as cnt FROM order_items WHERE order_id = ?',
        [ord.id]
      );
      if (Number(existingItems[0]?.cnt || 0) === 0) {
        for (const item of ord.items) {
          await conn.query(
            `INSERT INTO order_items (
               order_id, product_id, sku, product_name, seller_name, quantity,
               unit_price, selected_options_json, image_url
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              ord.id,
              item.productId || null,
              item.sku || '',
              item.title,
              item.sellerName || '',
              item.quantity,
              item.unitPrice,
              JSON.stringify(item.selectedOptions || {}),
              item.imageUrl || '',
            ]
          );
        }
      }
    }

    // Reviews
    for (const rev of db.reviews) {
      await conn.query(
        `INSERT IGNORE INTO product_reviews (
           id, product_id, user_id, author_name, rating, title, comment, verified_purchase
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          rev.id,
          rev.productId,
          rev.userId || null,
          rev.authorName,
          rev.rating,
          rev.title,
          rev.comment,
          rev.verifiedPurchase ? 1 : 0,
        ]
      );
    }

    // Refunds
    for (const ref of db.refunds) {
      await conn.query(
        `INSERT INTO refund_requests (
           id, refund_number, user_id, order_id, order_number, amount, reason, destination, status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status=VALUES(status)`,
        [
          ref.id,
          ref.refundNumber,
          ref.userId,
          ref.orderId,
          ref.orderNumber,
          ref.amount,
          ref.reason,
          ref.destination,
          ref.status,
        ]
      );
    }

    // Wallet transactions
    for (const wtx of db.walletTransactions) {
      await conn.query(
        `INSERT IGNORE INTO wallet_transactions (id, user_id, type, amount, description, reference)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          wtx.id,
          wtx.userId,
          wtx.type,
          wtx.amount,
          wtx.description,
          wtx.reference || null,
        ]
      );
    }

    // Contact messages
    for (const msg of db.contactMessages) {
      await conn.query(
        `INSERT IGNORE INTO contact_messages (id, ticket_number, full_name, email, subject, order_number, message)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          msg.id,
          msg.ticketNumber,
          msg.fullName,
          msg.email,
          msg.subject,
          msg.orderNumber || null,
          msg.message,
        ]
      );
    }

    // Admin credentials
    const [credRows] = await conn.query<RowDataPacket[]>(
      'SELECT id FROM admin_credentials ORDER BY id ASC LIMIT 1'
    );
    if (credRows.length > 0) {
      await conn.query(
        'UPDATE admin_credentials SET password_hash=?, api_key_hash=? WHERE id=?',
        [db.admin.passwordHash, db.admin.apiKeyHash, credRows[0].id]
      );
    } else {
      await conn.query(
        'INSERT INTO admin_credentials (password_hash, api_key_hash) VALUES (?, ?)',
        [db.admin.passwordHash, db.admin.apiKeyHash]
      );
    }

    // Page sections & Hero slides sync
    const secIds: string[] = [];
    for (const s of db.pageSections) {
      secIds.push(s.id);
      await conn.query(
        `INSERT INTO page_sections (
           id, section_key, title, subtitle, description, button_text,
           button_link, image_url, mobile_image_url, display_order, is_active
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           section_key=VALUES(section_key), title=VALUES(title), subtitle=VALUES(subtitle),
           description=VALUES(description), button_text=VALUES(button_text),
           button_link=VALUES(button_link), image_url=VALUES(image_url),
           mobile_image_url=VALUES(mobile_image_url), display_order=VALUES(display_order),
           is_active=VALUES(is_active)`,
        [
          s.id,
          s.section_key,
          s.title,
          s.subtitle,
          s.description,
          s.button_text,
          s.button_link,
          s.image_url,
          s.mobile_image_url,
          s.display_order,
          s.is_active ? 1 : 0,
        ]
      );
    }
    if (secIds.length > 0) {
      await conn.query(
        `DELETE FROM page_sections WHERE id NOT IN (${secIds.map(() => '?').join(',')})`,
        secIds
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
