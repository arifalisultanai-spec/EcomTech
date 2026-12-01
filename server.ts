import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  addMediaAsset,
  createNavigationLink,
  createPageSection,
  deleteMediaAsset,
  deleteNavigationLink,
  deletePageSection,
  getAllSiteData,
  getPublicConfig,
  isMysqlEnabled,
  pageSectionsToHeroSlides,
  storeConfigToSiteSettings,
  syncStateToMysqlAfterMutation,
  updateMediaAsset,
  updateNavigationLink,
  updatePageSection,
  updateStoreAndSiteSettings,
} from './server/db.ts';
import {
  ALLOWED_ORDER_STATUSES,
  createCustomerSessionToken,
  createSeedData,
  createSessionToken,
  hashApiKey,
  hashPassword,
  sanitizeCustomerUser,
  timingSafeEqualStr,
  verifyCustomerSessionToken,
  verifyPassword,
  verifySessionToken,
  type StoredCustomerUser,
} from './server/store.ts';
import {
  UPLOAD_DIR,
  deleteLocalUploadIfOwned,
  ensureUploadDir,
  saveUploadedImage,
  uploadMiddleware,
} from './server/upload.ts';
import { STANDARD_SHIPPING_FEE_INR } from './src/shared/currency.ts';
import type {
  AdminManagedUser,
  Category,
  ContactMessage,
  HeroSlide,
  MenuLocation,
  Order,
  OrderItem,
  OrderStatus,
  PageSection,
  Product,
  ProductReview,
  ProductReviewSummary,
  ProductVariantGroup,
  RefundRequest,
  TopCustomerSummary,
  TopProductSummary,
  WalletTransaction,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void> | void;

const asyncHandler =
  (fn: AsyncHandler) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeNavigationUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  if (trimmed.startsWith('#')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeColor(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

function isSafeAvatarImage(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    )
  ) {
    return trimmed.length <= 450_000;
  }
  return trimmed.length <= 1000 && isSafeImageUrl(trimmed);
}

function isSafeProductImage(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    )
  ) {
    return trimmed.length <= 450_000;
  }
  return trimmed.length <= 1500 && isSafeImageUrl(trimmed);
}

function computeReviewSummary(reviews: ProductReview[]): ProductReviewSummary {
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let sum = 0;
  for (const r of reviews) {
    breakdown[r.rating] += 1;
    sum += r.rating;
  }
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0;
  return { averageRating, totalReviews, breakdown };
}

async function isAdminAuthorized(req: Request): Promise<boolean> {
  const authHeader = req.header('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && verifySessionToken(token)) {
      return true;
    }
  }

  const apiKey = (req.header('x-api-key') || '').trim();
  if (apiKey) {
    const envApiKey = (process.env.ADMIN_API_KEY || '').trim();
    if (envApiKey && timingSafeEqualStr(apiKey, envApiKey)) {
      return true;
    }
    const db = await getAllSiteData();
    if (db.admin.apiKeyHash) {
      const providedHash = hashApiKey(apiKey);
      if (timingSafeEqualStr(providedHash, db.admin.apiKeyHash)) {
        return true;
      }
    }
  }

  return false;
}

const requireAdmin = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    if (!(await isAdminAuthorized(req))) {
      res.status(401).json({
        error:
          'Unauthorized. Provide a valid Bearer session token or X-API-Key header.',
      });
      return;
    }
    next();
  }
);

function getAuthenticatedCustomerId(req: Request): string | null {
  const authHeader = req.header('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  return verifyCustomerSessionToken(token);
}

const requireCustomer = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = getAuthenticatedCustomerId(req);
    if (!userId) {
      res.status(401).json({ error: 'Please sign in to access your profile.' });
      return;
    }
    const db = await getAllSiteData();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(401).json({ error: 'Account session is no longer valid.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({
        error: 'Your account has been suspended. Please contact support.',
      });
      return;
    }
    next();
  }
);

function buildAdminManagedUser(
  user: StoredCustomerUser,
  orders: Order[]
): AdminManagedUser {
  const emailLower = user.email.trim().toLowerCase();
  const userOrders = orders.filter(
    (ord) =>
      ord.userId === user.id ||
      (emailLower && ord.customer.email.trim().toLowerCase() === emailLower)
  );
  const nonCancelled = userOrders.filter((ord) => ord.status !== 'Cancelled');
  const totalSpent = Number(
    nonCancelled.reduce((sum, ord) => sum + ord.total, 0).toFixed(2)
  );
  let lastOrderAt: string | null = null;
  for (const ord of userOrders) {
    if (
      !lastOrderAt ||
      new Date(ord.createdAt).getTime() > new Date(lastOrderAt).getTime()
    ) {
      lastOrderAt = ord.createdAt;
    }
  }
  const base = sanitizeCustomerUser(user);
  return {
    ...base,
    status: base.status === 'suspended' ? 'suspended' : 'active',
    orderCount: userOrders.length,
    totalSpent,
    lastOrderAt,
  };
}

async function startServer(): Promise<void> {
  ensureUploadDir();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Serve uploaded media assets safely with nosniff
  app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      },
    })
  );

  // Public REST API CORS for native Android / external mobile clients (non-admin read & checkout)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const isPublicCatalogOrOrderCreate =
      req.method === 'GET' &&
      !req.path.startsWith('/admin') &&
      !req.path.startsWith('/auth') &&
      req.path !== '/orders';

    const isPublicOrderCreate =
      req.method === 'POST' && req.path === '/orders';

    if (isPublicCatalogOrOrderCreate || isPublicOrderCreate) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  // ---------------------------------------------------------------------------
  // 1. Public Storefront & Shared Android REST Endpoints
  // ---------------------------------------------------------------------------

  app.get(
    '/api/health',
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '2.0.0',
        storage: isMysqlEnabled() ? 'mysql' : 'json',
        counts: {
          categories: db.categories.length,
          products: db.products.length,
          orders: db.orders.length,
          pageSections: db.pageSections.length,
          navigationLinks: db.navigationLinks.length,
          mediaAssets: db.mediaLibrary.length,
        },
      });
    })
  );

  app.get(
    '/api/config',
    asyncHandler(async (_req: Request, res: Response) => {
      const config = await getPublicConfig();
      res.json(config);
    })
  );

  app.get(
    '/api/store-config',
    asyncHandler(async (_req: Request, res: Response) => {
      const pub = await getPublicConfig();
      res.json({ data: pub.storeConfig });
    })
  );

  app.get(
    '/api/categories',
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      const sorted = db.categories
        .filter((c) => c.is_active !== false)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      res.json({
        data: sorted,
        total: sorted.length,
      });
    })
  );

  app.get(
    '/api/products',
    asyncHandler(async (req: Request, res: Response) => {
      const db = await getAllSiteData();
      const q =
        typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
      const category =
        typeof req.query.category === 'string'
          ? req.query.category.trim().toLowerCase()
          : '';
      const seller =
        typeof req.query.seller === 'string'
          ? req.query.seller.trim().toLowerCase()
          : '';
      const sort =
        typeof req.query.sort === 'string' ? req.query.sort.trim() : 'featured';
      const featuredOnly = req.query.featured === 'true';
      const flashDealOnly = req.query.flashDeal === 'true';
      const latestOnly = req.query.latest === 'true';

      const page = Math.max(
        1,
        Number.parseInt(String(req.query.page || '1'), 10) || 1
      );
      const limit = Math.min(
        50,
        Math.max(1, Number.parseInt(String(req.query.limit || '12'), 10) || 12)
      );

      let filtered = [...db.products];

      if (q) {
        filtered = filtered.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q) ||
            p.sellerName.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q)
        );
      }

      if (category && category !== 'all') {
        filtered = filtered.filter(
          (p) =>
            p.categorySlug.toLowerCase() === category ||
            p.categoryId.toLowerCase() === category
        );
      }

      if (seller) {
        filtered = filtered.filter(
          (p) => p.sellerName.toLowerCase() === seller
        );
      }

      if (featuredOnly) {
        filtered = filtered.filter((p) => p.featured);
      }

      if (flashDealOnly) {
        filtered = filtered.filter((p) => p.flashDeal);
      }

      if (latestOnly && Array.isArray(db.storeConfig.latestProductIds)) {
        const orderIndex = new Map(
          db.storeConfig.latestProductIds.map((id, idx) => [id, idx])
        );
        filtered = filtered
          .filter((p) => orderIndex.has(p.id))
          .sort(
            (a, b) =>
              (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0)
          );
      } else {
        switch (sort) {
          case 'price_asc':
            filtered.sort((a, b) => a.price - b.price);
            break;
          case 'price_desc':
            filtered.sort((a, b) => b.price - a.price);
            break;
          case 'newest':
            filtered.sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            break;
          case 'featured':
          default:
            filtered.sort((a, b) => {
              if (a.featured !== b.featured) return a.featured ? -1 : 1;
              if (a.flashDeal !== b.flashDeal) return a.flashDeal ? -1 : 1;
              return (
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            });
            break;
        }
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      const paginated = filtered.slice(start, start + limit);

      res.json({
        data: paginated,
        pagination: {
          page: safePage,
          limit,
          total,
          totalPages,
        },
      });
    })
  );

  app.get(
    '/api/products/:id',
    asyncHandler(async (req: Request, res: Response) => {
      const db = await getAllSiteData();
      const idParam = String(req.params.id || '').trim();
      const product = db.products.find(
        (p) => p.id === idParam || p.slug === idParam
      );
      if (!product) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      const gallery =
        Array.isArray(product.images) && product.images.length > 0
          ? product.images
          : product.imageUrl
            ? [product.imageUrl]
            : [];
      const product_images = gallery.map((image_url, idx) => ({
        id: `pimg-${product.id}-${idx + 1}`,
        product_id: product.id,
        image_url,
        alt_text: product.title,
        sort_order: idx + 1,
      }));
      res.json({ data: product, product_images });
    })
  );

  app.get(
    '/api/products/:id/reviews',
    asyncHandler(async (req: Request, res: Response) => {
      const db = await getAllSiteData();
      const idParam = String(req.params.id || '').trim();
      const product = db.products.find(
        (p) => p.id === idParam || p.slug === idParam
      );
      if (!product) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }

      const customerUserId = getAuthenticatedCustomerId(req);
      const canReview = Boolean(
        customerUserId &&
          db.orders.some(
            (ord) =>
              ord.userId === customerUserId &&
              ord.status !== 'Cancelled' &&
              ord.items.some((item) => item.productId === product.id)
          )
      );

      const reviews = db.reviews
        .filter((r) => r.productId === product.id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      res.json({
        data: reviews,
        summary: computeReviewSummary(reviews),
        canReview,
      });
    })
  );

  app.post(
    '/api/products/:id/reviews',
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const customerUserId = getAuthenticatedCustomerId(req);
      if (!customerUserId) {
        res.status(401).json({
          error: 'Please sign in with an account that purchased this item.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const ratingNum = Number(body?.rating);
      const title = String(body?.title || '').trim();
      const comment = String(body?.comment || '').trim();

      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        res
          .status(400)
          .json({ error: 'Rating must be between 1 and 5 stars.' });
        return;
      }
      if (!title || title.length < 2) {
        res.status(400).json({ error: 'Please provide a short review title.' });
        return;
      }
      if (!comment || comment.length < 10) {
        res.status(400).json({
          error: 'Review comment must be at least 10 characters long.',
        });
        return;
      }

      let newReview!: ProductReview;
      let productReviews: ProductReview[] = [];

      await syncStateToMysqlAfterMutation((db) => {
        const product = db.products.find(
          (p) => p.id === idParam || p.slug === idParam
        );
        if (!product) {
          throw new HttpError(404, 'Product not found.');
        }

        const customerUser = db.users.find((u) => u.id === customerUserId);
        if (!customerUser) {
          throw new HttpError(
            401,
            'Please sign in with an account that purchased this item.'
          );
        }

        const hasPurchased = db.orders.some(
          (ord) =>
            ord.userId === customerUser.id &&
            ord.status !== 'Cancelled' &&
            ord.items.some((item) => item.productId === product.id)
        );
        if (!hasPurchased) {
          throw new HttpError(
            403,
            'Only customers who purchased this item can submit a review.'
          );
        }

        const rawName = String(
          body?.authorName || customerUser.fullName || ''
        ).trim();
        if (!rawName || rawName.length < 2) {
          throw new HttpError(
            400,
            'Please enter your name (at least 2 characters).'
          );
        }

        newReview = {
          id: `rev-${crypto.randomUUID().slice(0, 10)}`,
          productId: product.id,
          authorName: rawName.slice(0, 80),
          userId: customerUser.id,
          rating: ratingNum as 1 | 2 | 3 | 4 | 5,
          title: title.slice(0, 120),
          comment: comment.slice(0, 1500),
          verifiedPurchase: true,
          createdAt: new Date().toISOString(),
        };

        db.reviews.unshift(newReview);
        productReviews = db.reviews
          .filter((r) => r.productId === product.id)
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      });

      res.status(201).json({
        data: newReview,
        summary: computeReviewSummary(productReviews),
      });
    })
  );

  // Create order (from Web Storefront or Android Retrofit app)
  app.post(
    '/api/orders',
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as {
        source?: unknown;
        paymentMethod?: unknown;
        customer?: Record<string, unknown>;
        items?: Array<{
          productId?: unknown;
          quantity?: unknown;
          selectedOptions?: Record<string, unknown>;
        }>;
        notes?: unknown;
      };

      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }

      const customer = body.customer;
      if (!customer || typeof customer !== 'object') {
        res.status(400).json({ error: 'Customer details are required.' });
        return;
      }

      const fullName = String(customer.fullName || '').trim();
      const email = String(customer.email || '').trim();
      const phone = String(customer.phone || '').trim();
      const address = String(customer.address || '').trim();
      const city = String(customer.city || '').trim();
      const postalCode = String(customer.postalCode || '').trim();

      if (!fullName || !phone || !address || !city || !postalCode) {
        res.status(400).json({
          error:
            'Customer fullName, phone, address, city, and postalCode are required.',
        });
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res
          .status(400)
          .json({ error: 'Please provide a valid email address.' });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Order must contain at least one item.' });
        return;
      }

      const customerUserId = getAuthenticatedCustomerId(req);
      let newOrder!: Order;

      await syncStateToMysqlAfterMutation((db) => {
        const resolvedItems: OrderItem[] = [];
        const stockDeductions = new Map<string, number>();

        for (const rawItem of body.items!) {
          const productId = String(rawItem?.productId || '').trim();
          const quantity = Number(rawItem?.quantity);

          if (
            !productId ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
          ) {
            throw new HttpError(
              400,
              'Each item must include a valid productId and integer quantity (1-99).'
            );
          }

          const product = db.products.find((p) => p.id === productId);
          if (!product) {
            throw new HttpError(404, `Product not found: ${productId}`);
          }

          const priorQty = stockDeductions.get(product.id) || 0;
          if (product.stock < priorQty + quantity) {
            throw new HttpError(
              409,
              `Insufficient stock for ${product.title}. Available: ${product.stock}.`
            );
          }
          stockDeductions.set(product.id, priorQty + quantity);

          const safeOptions: Record<string, string> = {};
          if (
            rawItem.selectedOptions &&
            typeof rawItem.selectedOptions === 'object'
          ) {
            for (const [k, v] of Object.entries(rawItem.selectedOptions)) {
              if (typeof v === 'string' && k.trim()) {
                safeOptions[k.trim().slice(0, 40)] = v.trim().slice(0, 60);
              }
            }
          }

          resolvedItems.push({
            productId: product.id,
            sku: product.sku,
            title: product.title,
            sellerName: product.sellerName,
            unitPrice: product.price,
            quantity,
            selectedOptions: safeOptions,
            imageUrl: product.imageUrl,
          });
        }

        // Apply stock deductions atomically
        for (const [productId, qty] of stockDeductions.entries()) {
          const target = db.products.find((p) => p.id === productId);
          if (target) {
            target.stock = Math.max(0, target.stock - qty);
            target.updatedAt = new Date().toISOString();
          }
        }

        const subtotal = Number(
          resolvedItems
            .reduce((acc, item) => acc + item.unitPrice * item.quantity, 0)
            .toFixed(2)
        );
        const freeThreshold = db.storeConfig.freeShippingThreshold;
        const shippingFee =
          subtotal >= freeThreshold ? 0 : STANDARD_SHIPPING_FEE_INR;
        const total = Number((subtotal + shippingFee).toFixed(2));

        const allowedPayments = [
          'Cash on Delivery',
          'Card on Delivery',
          'Pay Online (Card)',
          'Pay Online (UPI)',
        ] as const;
        const rawPayment =
          body.paymentMethod === 'Pay Online'
            ? 'Pay Online (Card)'
            : body.paymentMethod;
        const paymentMethod = allowedPayments.includes(
          rawPayment as (typeof allowedPayments)[number]
        )
          ? (rawPayment as (typeof allowedPayments)[number])
          : 'Cash on Delivery';

        const orderNumSeq = 1044 + db.orders.length;
        const timestamp = new Date().toISOString();
        newOrder = {
          id: `ord-${crypto.randomUUID().slice(0, 8)}`,
          orderNumber: `KM-${orderNumSeq}`,
          ...(customerUserId ? { userId: customerUserId } : {}),
          source: body.source === 'android' ? 'android' : 'web',
          status: 'Pending',
          paymentMethod,
          customer: {
            fullName: fullName.slice(0, 120),
            email: email.slice(0, 140),
            phone: phone.slice(0, 40),
            address: address.slice(0, 220),
            city: city.slice(0, 80),
            postalCode: postalCode.slice(0, 20),
          },
          items: resolvedItems,
          subtotal,
          shippingFee,
          total,
          notes:
            typeof body.notes === 'string'
              ? body.notes.trim().slice(0, 400)
              : '',
          createdAt: timestamp,
          updatedAt: timestamp,
        };

        db.orders.unshift(newOrder);
      });

      res.status(201).json({ data: newOrder });
    })
  );

  // Public customer order tracking by orderNumber + contact (phone or email match)
  app.get(
    '/api/orders/track/:orderNumber',
    asyncHandler(async (req: Request, res: Response) => {
      const orderNumber = String(req.params.orderNumber || '')
        .trim()
        .toUpperCase();
      const contact = String(req.query.contact || '')
        .trim()
        .toLowerCase();

      if (!orderNumber || !contact) {
        res.status(400).json({
          error: 'Both orderNumber and contact (email or phone) are required.',
        });
        return;
      }

      const db = await getAllSiteData();
      const order = db.orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === orderNumber &&
          (o.customer.email.toLowerCase() === contact ||
            (o.customer.phone
              .replace(/\D/g, '')
              .endsWith(contact.replace(/\D/g, '')) &&
              contact.replace(/\D/g, '').length >= 4))
      );

      if (!order) {
        res.status(404).json({ error: 'Order not found for those details.' });
        return;
      }

      res.json({
        data: {
          orderNumber: order.orderNumber,
          status: order.status,
          paymentMethod: order.paymentMethod,
          items: order.items,
          subtotal: order.subtotal,
          shippingFee: order.shippingFee,
          total: order.total,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        },
      });
    })
  );

  app.post(
    '/api/contact',
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const fullName = String(body?.fullName || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const subject = String(body?.subject || '').trim();
      const orderNumber = String(body?.orderNumber || '').trim();
      const message = String(body?.message || '').trim();

      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: 'Please provide your full name.' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res
          .status(400)
          .json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (!subject || subject.length < 3) {
        res.status(400).json({ error: 'Please provide a brief subject.' });
        return;
      }
      if (!message || message.length < 10) {
        res.status(400).json({
          error: 'Message must be at least 10 characters long.',
        });
        return;
      }

      let entry!: ContactMessage;
      await syncStateToMysqlAfterMutation((db) => {
        const ticketSeq = 2100 + db.contactMessages.length + 1;
        entry = {
          id: `msg-${crypto.randomUUID().slice(0, 10)}`,
          ticketNumber: `ET-${ticketSeq}`,
          fullName: fullName.slice(0, 120),
          email: email.slice(0, 140),
          subject: subject.slice(0, 140),
          ...(orderNumber ? { orderNumber: orderNumber.slice(0, 40) } : {}),
          message: message.slice(0, 2000),
          createdAt: new Date().toISOString(),
        };
        db.contactMessages.unshift(entry);
      });

      res.status(201).json({ data: entry });
    })
  );

  // ---------------------------------------------------------------------------
  // 1b. Customer Authentication & Profile Endpoints
  // ---------------------------------------------------------------------------

  app.post(
    '/api/auth/register',
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const fullName = String(body?.fullName || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const phone = String(body?.phone || '').trim();
      const address = String(body?.address || '').trim();
      const city = String(body?.city || '').trim();
      const postalCode = String(body?.postalCode || '').trim();

      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: 'Full name is required.' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res
          .status(400)
          .json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({
          error: 'Password must be at least 8 characters long.',
        });
        return;
      }

      let newUser!: StoredCustomerUser;
      await syncStateToMysqlAfterMutation((db) => {
        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          throw new HttpError(
            409,
            'An account with this email already exists. Please sign in.'
          );
        }

        const now = new Date().toISOString();
        newUser = {
          id: `usr-${crypto.randomUUID().slice(0, 10)}`,
          fullName: fullName.slice(0, 120),
          email: email.slice(0, 140),
          phone: phone.slice(0, 40),
          address: address.slice(0, 220),
          city: city.slice(0, 80),
          postalCode: postalCode.slice(0, 20),
          avatarUrl: '',
          walletBalance: 0,
          favoriteIds: [],
          status: 'active',
          passwordHash: hashPassword(password),
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(newUser);
      });

      const session = createCustomerSessionToken(newUser.id);
      res.status(201).json({
        ...session,
        user: sanitizeCustomerUser(newUser),
      });
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const db = await getAllSiteData();
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      if (user.status === 'suspended') {
        res.status(403).json({
          error: 'Your account has been suspended. Please contact support.',
        });
        return;
      }

      const session = createCustomerSessionToken(user.id);
      res.json({
        ...session,
        user: sanitizeCustomerUser(user),
      });
    })
  );

  app.get(
    '/api/auth/me',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const db = await getAllSiteData();
      const user = db.users.find((u) => u.id === userId);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({ data: sanitizeCustomerUser(user) });
    })
  );

  app.patch(
    '/api/auth/profile',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const body = req.body as Record<string, unknown>;
      let updatedUser!: StoredCustomerUser;

      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }

        if (
          typeof body.fullName === 'string' &&
          body.fullName.trim().length >= 2
        ) {
          user.fullName = body.fullName.trim().slice(0, 120);
        }
        if (typeof body.phone === 'string') {
          user.phone = body.phone.trim().slice(0, 40);
        }
        if (typeof body.address === 'string') {
          user.address = body.address.trim().slice(0, 220);
        }
        if (typeof body.city === 'string') {
          user.city = body.city.trim().slice(0, 80);
        }
        if (typeof body.postalCode === 'string') {
          user.postalCode = body.postalCode.trim().slice(0, 20);
        }
        if (typeof body.avatarUrl === 'string') {
          const nextAvatar = body.avatarUrl.trim();
          if (!isSafeAvatarImage(nextAvatar)) {
            throw new HttpError(
              400,
              'Please upload a valid PNG, JPG, WebP, or GIF image under 300 KB.'
            );
          }
          user.avatarUrl = nextAvatar;
        }

        user.updatedAt = new Date().toISOString();
        updatedUser = user;
      });

      res.json({ data: sanitizeCustomerUser(updatedUser) });
    })
  );

  app.get(
    '/api/auth/orders',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const db = await getAllSiteData();
      const orders = db.orders.filter((o) => o.userId === userId);
      res.json({ data: orders });
    })
  );

  app.patch(
    '/api/auth/password',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const body = req.body as Record<string, unknown>;
      const currentPassword = String(body?.currentPassword || '');
      const newPassword = String(body?.newPassword || '');

      if (!currentPassword || !newPassword) {
        res
          .status(400)
          .json({ error: 'Current and new passwords are required.' });
        return;
      }
      if (newPassword.length < 8) {
        res.status(400).json({
          error: 'New password must be at least 8 characters long.',
        });
        return;
      }

      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }
        if (!verifyPassword(currentPassword, user.passwordHash)) {
          throw new HttpError(401, 'Current password is incorrect.');
        }

        user.passwordHash = hashPassword(newPassword);
        user.updatedAt = new Date().toISOString();
      });

      res.json({ updated: true });
    })
  );

  app.get(
    '/api/auth/refunds',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const db = await getAllSiteData();
      const refunds = db.refunds.filter((r) => r.userId === userId);
      res.json({ data: refunds });
    })
  );

  app.post(
    '/api/auth/refunds',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const body = req.body as Record<string, unknown>;
      const orderId = String(body?.orderId || '').trim();
      const reason = String(body?.reason || '').trim();
      const destination =
        body?.destination === 'TechAiMart Wallet' ||
        body?.destination === 'EcomTech Wallet'
          ? 'TechAiMart Wallet'
          : 'Original Payment Method';

      if (!orderId) {
        res.status(400).json({ error: 'Please select an order.' });
        return;
      }
      if (!reason || reason.length < 5) {
        res.status(400).json({
          error: 'Please provide a refund reason (at least 5 characters).',
        });
        return;
      }

      let refund!: RefundRequest;
      let targetUser!: StoredCustomerUser;

      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }

        const order = db.orders.find(
          (o) => o.id === orderId && o.userId === userId
        );
        if (!order) {
          throw new HttpError(404, 'Order not found in your account.');
        }

        if (order.status === 'Cancelled') {
          throw new HttpError(
            400,
            'Cancelled orders are not eligible for refund.'
          );
        }

        const existing = db.refunds.find(
          (r) =>
            r.orderId === order.id &&
            r.userId === userId &&
            r.status !== 'Rejected'
        );
        if (existing) {
          throw new HttpError(
            409,
            `A refund request (${existing.refundNumber}) already exists for ${order.orderNumber}.`
          );
        }

        const now = new Date().toISOString();
        const seq = 3100 + db.refunds.length + 1;
        const isWalletCredit = destination === 'TechAiMart Wallet';
        refund = {
          id: `ref-${crypto.randomUUID().slice(0, 10)}`,
          refundNumber: `RF-${seq}`,
          userId: user.id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          amount: order.total,
          reason: reason.slice(0, 500),
          destination,
          status: isWalletCredit ? 'Completed' : 'Requested',
          createdAt: now,
          updatedAt: now,
        };

        db.refunds.unshift(refund);

        if (isWalletCredit) {
          const currentBalance =
            typeof user.walletBalance === 'number' ? user.walletBalance : 0;
          user.walletBalance = Number(
            (currentBalance + order.total).toFixed(2)
          );
          user.updatedAt = now;
          const tx: WalletTransaction = {
            id: `wtx-${crypto.randomUUID().slice(0, 10)}`,
            userId: user.id,
            type: 'credit',
            amount: order.total,
            description: `Refund credit for order ${order.orderNumber}`,
            reference: refund.refundNumber,
            createdAt: now,
          };
          db.walletTransactions.unshift(tx);
        }

        targetUser = user;
      });

      res.status(201).json({
        data: refund,
        user: sanitizeCustomerUser(targetUser),
      });
    })
  );

  app.get(
    '/api/auth/wallet',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const db = await getAllSiteData();
      const user = db.users.find((u) => u.id === userId);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      const transactions = db.walletTransactions.filter(
        (t) => t.userId === userId
      );
      res.json({
        data: {
          balance:
            typeof user.walletBalance === 'number'
              ? Number(user.walletBalance.toFixed(2))
              : 0,
          transactions,
        },
      });
    })
  );

  app.post(
    '/api/auth/wallet/topup',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const body = req.body as Record<string, unknown>;
      const amount = Number(body?.amount);
      const method = body?.method === 'UPI' ? 'UPI' : 'Card';

      if (!Number.isFinite(amount) || amount < 1 || amount > 100000) {
        res.status(400).json({
          error: 'Top-up amount must be between 1 and 1,00,000.',
        });
        return;
      }

      let transaction!: WalletTransaction;
      let targetUser!: StoredCustomerUser;

      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }

        const normalizedAmount = Number(amount.toFixed(2));
        const now = new Date().toISOString();
        const currentBalance =
          typeof user.walletBalance === 'number' ? user.walletBalance : 0;
        user.walletBalance = Number(
          (currentBalance + normalizedAmount).toFixed(2)
        );
        user.updatedAt = now;

        transaction = {
          id: `wtx-${crypto.randomUUID().slice(0, 10)}`,
          userId: user.id,
          type: 'credit',
          amount: normalizedAmount,
          description: `Wallet top-up via ${method}`,
          reference: `TOP-${Date.now().toString().slice(-6)}`,
          createdAt: now,
        };
        db.walletTransactions.unshift(transaction);
        targetUser = user;
      });

      res.status(201).json({
        data: {
          balance: targetUser.walletBalance,
          transaction,
          user: sanitizeCustomerUser(targetUser),
        },
      });
    })
  );

  app.get(
    '/api/auth/favorites',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const db = await getAllSiteData();
      const user = db.users.find((u) => u.id === userId);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      const validProductIds = new Set(db.products.map((p) => p.id));
      const favoriteIds = (user.favoriteIds || []).filter((id) =>
        validProductIds.has(id)
      );
      res.json({ data: favoriteIds });
    })
  );

  app.post(
    '/api/auth/favorites/:productId',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const productId = String(req.params.productId || '').trim();
      if (!productId) {
        res.status(400).json({ error: 'Product ID is required.' });
        return;
      }

      let nextFavorites: string[] = [];
      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }
        const product = db.products.find((p) => p.id === productId);
        if (!product) {
          throw new HttpError(404, 'Product not found.');
        }
        const current = Array.isArray(user.favoriteIds) ? user.favoriteIds : [];
        if (!current.includes(product.id)) {
          user.favoriteIds = [...current, product.id];
          user.updatedAt = new Date().toISOString();
        } else {
          user.favoriteIds = current;
        }
        nextFavorites = user.favoriteIds;
      });

      res.status(200).json({ data: nextFavorites });
    })
  );

  app.delete(
    '/api/auth/favorites/:productId',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      const productId = String(req.params.productId || '').trim();
      let nextFavorites: string[] = [];

      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }
        const current = Array.isArray(user.favoriteIds) ? user.favoriteIds : [];
        user.favoriteIds = current.filter((id) => id !== productId);
        user.updatedAt = new Date().toISOString();
        nextFavorites = user.favoriteIds;
      });

      res.json({ data: nextFavorites });
    })
  );

  app.delete(
    '/api/auth/favorites',
    requireCustomer,
    asyncHandler(async (req: Request, res: Response) => {
      const userId = getAuthenticatedCustomerId(req);
      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === userId);
        if (!user) {
          throw new HttpError(404, 'Account not found.');
        }
        user.favoriteIds = [];
        user.updatedAt = new Date().toISOString();
      });

      res.json({ data: [] });
    })
  );

  // ---------------------------------------------------------------------------
  // 2. Admin Auth & Protected Order / Catalog / CMS / Media Endpoints
  // ---------------------------------------------------------------------------

  app.get(
    '/api/admin/auth/status',
    asyncHandler(async (req: Request, res: Response) => {
      const db = await getAllSiteData();
      const envPasscodeConfigured = Boolean(
        process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
      );
      const needsSetup = !envPasscodeConfigured && !db.admin.passwordHash;
      const authenticated = await isAdminAuthorized(req);
      const hasApiKey = Boolean(
        (process.env.ADMIN_API_KEY && process.env.ADMIN_API_KEY.trim()) ||
          db.admin.apiKeyHash
      );

      res.json({
        needsSetup,
        envPasscodeConfigured,
        authenticated,
        hasApiKey,
      });
    })
  );

  app.post(
    '/api/admin/auth/setup',
    asyncHandler(async (req: Request, res: Response) => {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPasscode) {
        res.status(403).json({
          error: 'Admin passcode is configured via environment secret.',
        });
        return;
      }

      const password = String(
        (req.body as { password?: unknown })?.password || ''
      );
      if (password.length < 8) {
        res.status(400).json({
          error: 'Choose an admin password with at least 8 characters.',
        });
        return;
      }

      await syncStateToMysqlAfterMutation((db) => {
        if (db.admin.passwordHash) {
          throw new HttpError(
            409,
            'Admin password has already been claimed. Please sign in.'
          );
        }
        db.admin.passwordHash = hashPassword(password);
      });

      const session = createSessionToken();
      res.status(201).json(session);
    })
  );

  app.post(
    '/api/admin/auth/login',
    asyncHandler(async (req: Request, res: Response) => {
      const password = String(
        (req.body as { password?: unknown })?.password || ''
      );
      if (!password) {
        res.status(400).json({ error: 'Password is required.' });
        return;
      }

      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPasscode) {
        if (!timingSafeEqualStr(password, envPasscode)) {
          res.status(401).json({ error: 'Invalid admin credentials.' });
          return;
        }
        res.json(createSessionToken());
        return;
      }

      const db = await getAllSiteData();
      if (!db.admin.passwordHash) {
        res.status(400).json({
          error: 'Admin password has not been configured yet.',
        });
        return;
      }

      if (!verifyPassword(password, db.admin.passwordHash)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }

      res.json(createSessionToken());
    })
  );

  app.post(
    '/api/admin/api-key',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const rawKey = `km_live_${crypto.randomBytes(24).toString('hex')}`;
      await syncStateToMysqlAfterMutation((db) => {
        db.admin.apiKeyHash = hashApiKey(rawKey);
      });
      res.status(201).json({
        apiKey: rawKey,
        note: 'Store this key securely in your Android BuildConfig or server environment. It will not be shown again.',
      });
    })
  );

  app.get(
    '/api/admin/dashboard',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      const totalProducts = db.products.length;
      const activeOrders = db.orders.filter(
        (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
      ).length;
      const totalRevenue = Number(
        db.orders
          .filter((o) => o.status !== 'Cancelled')
          .reduce((sum, o) => sum + o.total, 0)
          .toFixed(2)
      );
      const lowStockProducts = db.products.filter((p) => p.stock <= 5);
      const recentOrders = db.orders.slice(0, 6);

      const userById = new Map<string, StoredCustomerUser>();
      const userByEmail = new Map<string, StoredCustomerUser>();
      for (const u of db.users) {
        userById.set(u.id, u);
        if (u.email.trim()) {
          userByEmail.set(u.email.trim().toLowerCase(), u);
        }
      }

      const customerTotals = new Map<string, TopCustomerSummary>();
      for (const ord of db.orders) {
        if (ord.status === 'Cancelled') continue;

        const emailLower = ord.customer.email.trim().toLowerCase();
        const matchedUser =
          (ord.userId ? userById.get(ord.userId) : undefined) ||
          (emailLower ? userByEmail.get(emailLower) : undefined);

        const cleanPhone = ord.customer.phone.replace(/\D/g, '');
        const customerKey = matchedUser
          ? `user:${matchedUser.id}`
          : emailLower
            ? `email:${emailLower}`
            : cleanPhone
              ? `phone:${cleanPhone}`
              : `name:${ord.customer.fullName.trim().toLowerCase()}`;

        const itemCount = ord.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        );
        const existing = customerTotals.get(customerKey);

        if (!existing) {
          customerTotals.set(customerKey, {
            customerKey,
            fullName: matchedUser?.fullName || ord.customer.fullName,
            email: matchedUser?.email || ord.customer.email,
            phone: ord.customer.phone || matchedUser?.phone || '',
            city: ord.customer.city || matchedUser?.city || '',
            orderCount: 1,
            itemsPurchased: itemCount,
            totalSpent: Number(ord.total.toFixed(2)),
            lastOrderAt: ord.createdAt,
            isRegistered: Boolean(matchedUser),
            avatarUrl: matchedUser?.avatarUrl || '',
          });
        } else {
          existing.orderCount += 1;
          existing.itemsPurchased += itemCount;
          existing.totalSpent = Number(
            (existing.totalSpent + ord.total).toFixed(2)
          );
          if (
            new Date(ord.createdAt).getTime() >
            new Date(existing.lastOrderAt).getTime()
          ) {
            existing.lastOrderAt = ord.createdAt;
            if (!existing.city && ord.customer.city)
              existing.city = ord.customer.city;
            if (!existing.phone && ord.customer.phone)
              existing.phone = ord.customer.phone;
          }
        }
      }

      const topCustomers = Array.from(customerTotals.values())
        .sort((a, b) => {
          if (b.totalSpent !== a.totalSpent) return b.totalSpent - a.totalSpent;
          if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
          return (
            new Date(b.lastOrderAt).getTime() -
            new Date(a.lastOrderAt).getTime()
          );
        })
        .slice(0, 10);

      const productById = new Map<string, Product>();
      for (const p of db.products) {
        productById.set(p.id, p);
      }

      const productTotals = new Map<
        string,
        TopProductSummary & { _orderIds: Set<string> }
      >();
      for (const ord of db.orders) {
        if (ord.status === 'Cancelled') continue;
        for (const item of ord.items) {
          const key = item.productId || item.sku || item.title;
          if (!key) continue;
          const catalogProduct = item.productId
            ? productById.get(item.productId)
            : undefined;
          const itemRevenue = Number(
            (item.unitPrice * item.quantity).toFixed(2)
          );
          const existing = productTotals.get(key);

          if (!existing) {
            productTotals.set(key, {
              productId: item.productId,
              sku: catalogProduct?.sku || item.sku,
              title: catalogProduct?.title || item.title,
              sellerName: catalogProduct?.sellerName || item.sellerName,
              categoryName: catalogProduct?.categoryName || 'Catalog',
              imageUrl: catalogProduct?.imageUrl || item.imageUrl,
              unitsSold: item.quantity,
              orderCount: 1,
              totalRevenue: itemRevenue,
              currentStock: catalogProduct ? catalogProduct.stock : null,
              _orderIds: new Set([ord.id]),
            });
          } else {
            existing.unitsSold += item.quantity;
            existing.totalRevenue = Number(
              (existing.totalRevenue + itemRevenue).toFixed(2)
            );
            if (!existing._orderIds.has(ord.id)) {
              existing._orderIds.add(ord.id);
              existing.orderCount += 1;
            }
          }
        }
      }

      const topSellingProducts: TopProductSummary[] = Array.from(
        productTotals.values()
      )
        .map(({ _orderIds: _, ...summary }) => summary)
        .sort((a, b) => {
          if (b.unitsSold !== a.unitsSold) return b.unitsSold - a.unitsSold;
          if (b.totalRevenue !== a.totalRevenue)
            return b.totalRevenue - a.totalRevenue;
          return b.orderCount - a.orderCount;
        })
        .slice(0, 10);

      res.json({
        data: {
          totalProducts,
          activeOrders,
          totalRevenue,
          lowStockCount: lowStockProducts.length,
          recentOrders,
          lowStockProducts,
          topCustomers,
          topSellingProducts,
        },
      });
    })
  );

  // Admin Users Management
  app.get(
    '/api/admin/users',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const db = await getAllSiteData();
      const q =
        typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
      const statusFilter =
        typeof req.query.status === 'string'
          ? req.query.status.trim().toLowerCase()
          : 'all';

      let users = db.users
        .map((u) => buildAdminManagedUser(u, db.orders))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

      if (statusFilter === 'active' || statusFilter === 'suspended') {
        users = users.filter((u) => u.status === statusFilter);
      }

      if (q) {
        users = users.filter(
          (u) =>
            u.fullName.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.phone.toLowerCase().includes(q) ||
            u.city.toLowerCase().includes(q)
        );
      }

      res.json({
        data: users,
        total: users.length,
      });
    })
  );

  app.post(
    '/api/admin/users',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const fullName = String(body?.fullName || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');
      const phone = String(body?.phone || '').trim();
      const address = String(body?.address || '').trim();
      const city = String(body?.city || '').trim();
      const postalCode = String(body?.postalCode || '').trim();
      const status = body?.status === 'suspended' ? 'suspended' : 'active';
      const rawWallet =
        body?.walletBalance !== undefined && body?.walletBalance !== ''
          ? Number(body.walletBalance)
          : 0;

      if (!fullName || fullName.length < 2) {
        res.status(400).json({
          error: 'Full name is required (at least 2 characters).',
        });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res
          .status(400)
          .json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (password.length < 8) {
        res
          .status(400)
          .json({ error: 'Password must be at least 8 characters long.' });
        return;
      }
      if (!Number.isFinite(rawWallet) || rawWallet < 0 || rawWallet > 1000000) {
        res.status(400).json({
          error: 'Initial wallet balance must be between 0 and 10,00,000.',
        });
        return;
      }

      let managed!: AdminManagedUser;
      await syncStateToMysqlAfterMutation((db) => {
        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          throw new HttpError(409, 'A user with this email already exists.');
        }

        const now = new Date().toISOString();
        const walletBalance = Number(rawWallet.toFixed(2));
        const newUser: StoredCustomerUser = {
          id: `usr-${crypto.randomUUID().slice(0, 10)}`,
          fullName: fullName.slice(0, 120),
          email: email.slice(0, 140),
          phone: phone.slice(0, 40),
          address: address.slice(0, 220),
          city: city.slice(0, 80),
          postalCode: postalCode.slice(0, 20),
          avatarUrl: '',
          walletBalance,
          status,
          passwordHash: hashPassword(password),
          createdAt: now,
          updatedAt: now,
        };

        db.users.push(newUser);

        if (walletBalance > 0) {
          db.walletTransactions.unshift({
            id: `wtx-${crypto.randomUUID().slice(0, 10)}`,
            userId: newUser.id,
            type: 'credit',
            amount: walletBalance,
            description: 'Initial wallet credit by admin',
            reference: `ADM-${Date.now().toString().slice(-6)}`,
            createdAt: now,
          });
        }

        managed = buildAdminManagedUser(newUser, db.orders);
      });

      res.status(201).json({ data: managed });
    })
  );

  app.patch(
    '/api/admin/users/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const body = req.body as Record<string, unknown>;
      let managed!: AdminManagedUser;

      await syncStateToMysqlAfterMutation((db) => {
        const user = db.users.find((u) => u.id === idParam);
        if (!user) {
          throw new HttpError(404, 'User not found.');
        }

        if (typeof body.fullName === 'string') {
          const trimmed = body.fullName.trim();
          if (trimmed.length < 2) {
            throw new HttpError(
              400,
              'Full name must be at least 2 characters.'
            );
          }
          user.fullName = trimmed.slice(0, 120);
        }
        if (typeof body.phone === 'string') {
          user.phone = body.phone.trim().slice(0, 40);
        }
        if (typeof body.address === 'string') {
          user.address = body.address.trim().slice(0, 220);
        }
        if (typeof body.city === 'string') {
          user.city = body.city.trim().slice(0, 80);
        }
        if (typeof body.postalCode === 'string') {
          user.postalCode = body.postalCode.trim().slice(0, 20);
        }
        if (body.status !== undefined) {
          if (body.status !== 'active' && body.status !== 'suspended') {
            throw new HttpError(
              400,
              'Invalid user status. Use active or suspended.'
            );
          }
          user.status = body.status;
        }

        if (
          typeof body.newPassword === 'string' &&
          body.newPassword.length > 0
        ) {
          if (body.newPassword.length < 8) {
            throw new HttpError(
              400,
              'New password must be at least 8 characters long.'
            );
          }
          user.passwordHash = hashPassword(body.newPassword);
        }

        if (
          body.walletAdjustment !== undefined &&
          body.walletAdjustment !== null &&
          body.walletAdjustment !== ''
        ) {
          const adj = Number(body.walletAdjustment);
          if (!Number.isFinite(adj) || adj === 0 || Math.abs(adj) > 1000000) {
            throw new HttpError(
              400,
              'Wallet adjustment must be a non-zero number up to 10,00,000.'
            );
          }
          const currentBalance =
            typeof user.walletBalance === 'number' ? user.walletBalance : 0;
          const nextBalance = Number((currentBalance + adj).toFixed(2));
          if (nextBalance < 0) {
            throw new HttpError(400, 'Wallet balance cannot become negative.');
          }
          user.walletBalance = nextBalance;
          const note =
            typeof body.walletNote === 'string' && body.walletNote.trim()
              ? body.walletNote.trim().slice(0, 140)
              : adj > 0
                ? 'Admin wallet credit'
                : 'Admin wallet debit';
          db.walletTransactions.unshift({
            id: `wtx-${crypto.randomUUID().slice(0, 10)}`,
            userId: user.id,
            type: adj > 0 ? 'credit' : 'debit',
            amount: Number(Math.abs(adj).toFixed(2)),
            description: note,
            reference: `ADM-${Date.now().toString().slice(-6)}`,
            createdAt: new Date().toISOString(),
          });
        }

        user.updatedAt = new Date().toISOString();
        managed = buildAdminManagedUser(user, db.orders);
      });

      res.json({ data: managed });
    })
  );

  app.delete(
    '/api/admin/users/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      await syncStateToMysqlAfterMutation((db) => {
        const index = db.users.findIndex((u) => u.id === idParam);
        if (index === -1) {
          throw new HttpError(404, 'User not found.');
        }
        db.users.splice(index, 1);
        db.walletTransactions = db.walletTransactions.filter(
          (t) => t.userId !== idParam
        );
      });
      res.json({ deleted: true, id: idParam });
    })
  );

  // Protected Orders list & status update
  app.get(
    '/api/orders',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const db = await getAllSiteData();
      const status =
        typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const q =
        typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
      const page = Math.max(
        1,
        Number.parseInt(String(req.query.page || '1'), 10) || 1
      );
      const limit = Math.min(
        50,
        Math.max(1, Number.parseInt(String(req.query.limit || '20'), 10) || 20)
      );

      let filtered = [...db.orders];
      if (status && status !== 'All') {
        filtered = filtered.filter((o) => o.status === status);
      }
      if (q) {
        filtered = filtered.filter(
          (o) =>
            o.orderNumber.toLowerCase().includes(q) ||
            o.customer.fullName.toLowerCase().includes(q) ||
            o.customer.email.toLowerCase().includes(q) ||
            o.customer.phone.toLowerCase().includes(q)
        );
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;

      res.json({
        data: filtered.slice(start, start + limit),
        pagination: {
          page: safePage,
          limit,
          total,
          totalPages,
        },
      });
    })
  );

  app.patch(
    '/api/orders/:id/status',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const nextStatus = String(
        (req.body as { status?: unknown })?.status || ''
      ).trim() as OrderStatus;

      if (!ALLOWED_ORDER_STATUSES.includes(nextStatus)) {
        res.status(400).json({
          error: `Invalid status. Allowed values: ${ALLOWED_ORDER_STATUSES.join(
            ', '
          )}`,
        });
        return;
      }

      let updatedOrder!: Order;
      await syncStateToMysqlAfterMutation((db) => {
        const order = db.orders.find(
          (o) => o.id === idParam || o.orderNumber === idParam
        );
        if (!order) {
          throw new HttpError(404, 'Order not found.');
        }
        order.status = nextStatus;
        order.updatedAt = new Date().toISOString();
        updatedOrder = order;
      });

      res.json({ data: updatedOrder });
    })
  );

  // Admin Categories CRUD
  app.get(
    '/api/admin/categories',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      const sorted = [...db.categories].sort(
        (a, b) => a.displayOrder - b.displayOrder
      );
      res.json({ data: sorted, total: sorted.length });
    })
  );

  app.post(
    '/api/admin/categories',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as {
        name?: unknown;
        slug?: unknown;
        description?: unknown;
        imageUrl?: unknown;
        icon_url?: unknown;
        banner_url?: unknown;
        displayOrder?: unknown;
        is_active?: unknown;
      };

      const name = String(body?.name || '').trim();
      if (!name) {
        res.status(400).json({ error: 'Category name is required.' });
        return;
      }

      const rawSlug = slugify(String(body?.slug || name));
      if (!rawSlug) {
        res.status(400).json({ error: 'Valid category slug is required.' });
        return;
      }

      const imageUrl = String(
        body?.imageUrl ||
          body?.banner_url ||
          '/src/assets/images/prod_headphones_1795504131254.jpg'
      ).trim();
      if (!isSafeImageUrl(imageUrl)) {
        res.status(400).json({ error: 'Invalid category image URL.' });
        return;
      }

      const iconUrl =
        typeof body?.icon_url === 'string' && body.icon_url.trim()
          ? body.icon_url.trim()
          : imageUrl;
      if (!isSafeImageUrl(iconUrl)) {
        res.status(400).json({ error: 'Invalid category icon URL.' });
        return;
      }

      let category!: Category;
      await syncStateToMysqlAfterMutation((db) => {
        if (db.categories.some((c) => c.slug === rawSlug)) {
          throw new HttpError(409, 'A category with this slug already exists.');
        }

        category = {
          id: `cat-${crypto.randomUUID().slice(0, 8)}`,
          name: name.slice(0, 60),
          slug: rawSlug.slice(0, 60),
          description: String(body?.description || '').trim().slice(0, 200),
          imageUrl,
          icon_url: iconUrl,
          banner_url: imageUrl,
          displayOrder: Number(body?.displayOrder) || db.categories.length + 1,
          is_active: body?.is_active !== false,
          createdAt: new Date().toISOString(),
        };

        db.categories.push(category);
      });

      res.status(201).json({ data: category });
    })
  );

  app.patch(
    '/api/admin/categories/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const body = req.body as {
        name?: unknown;
        slug?: unknown;
        description?: unknown;
        imageUrl?: unknown;
        icon_url?: unknown;
        banner_url?: unknown;
        displayOrder?: unknown;
        is_active?: unknown;
      };

      let updatedCategory!: Category;
      await syncStateToMysqlAfterMutation((db) => {
        const category = db.categories.find((c) => c.id === idParam);
        if (!category) {
          throw new HttpError(404, 'Category not found.');
        }

        if (typeof body.name === 'string' && body.name.trim()) {
          category.name = body.name.trim().slice(0, 60);
          for (const p of db.products) {
            if (p.categoryId === category.id) {
              p.categoryName = category.name;
            }
          }
        }
        if (typeof body.slug === 'string' && body.slug.trim()) {
          const nextSlug = slugify(body.slug);
          if (
            nextSlug &&
            nextSlug !== category.slug &&
            !db.categories.some((c) => c.slug === nextSlug)
          ) {
            category.slug = nextSlug.slice(0, 60);
            for (const p of db.products) {
              if (p.categoryId === category.id) {
                p.categorySlug = category.slug;
              }
            }
          }
        }
        if (typeof body.description === 'string') {
          category.description = body.description.trim().slice(0, 200);
        }
        const nextImg =
          typeof body.imageUrl === 'string' && body.imageUrl.trim()
            ? body.imageUrl.trim()
            : typeof body.banner_url === 'string' && body.banner_url.trim()
              ? body.banner_url.trim()
              : '';
        if (nextImg) {
          if (!isSafeImageUrl(nextImg)) {
            throw new HttpError(400, 'Invalid image URL.');
          }
          category.imageUrl = nextImg;
          category.banner_url = nextImg;
        }
        if (typeof body.icon_url === 'string' && body.icon_url.trim()) {
          if (!isSafeImageUrl(body.icon_url)) {
            throw new HttpError(400, 'Invalid icon URL.');
          }
          category.icon_url = body.icon_url.trim();
        }
        if (
          typeof body.displayOrder === 'number' &&
          Number.isFinite(body.displayOrder)
        ) {
          category.displayOrder = body.displayOrder;
        }
        if (typeof body.is_active === 'boolean') {
          category.is_active = body.is_active;
        }

        updatedCategory = category;
      });

      res.json({ data: updatedCategory });
    })
  );

  app.delete(
    '/api/admin/categories/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      await syncStateToMysqlAfterMutation((db) => {
        const index = db.categories.findIndex((c) => c.id === idParam);
        if (index === -1) {
          throw new HttpError(404, 'Category not found.');
        }
        if (db.products.some((p) => p.categoryId === idParam)) {
          throw new HttpError(
            409,
            'Cannot delete a category that still has assigned products.'
          );
        }
        db.categories.splice(index, 1);
      });
      res.json({ deleted: true, id: idParam });
    })
  );

  // Admin Products CRUD
  app.post(
    '/api/admin/products',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as {
        sku?: unknown;
        title?: unknown;
        description?: unknown;
        categoryId?: unknown;
        sellerName?: unknown;
        price?: unknown;
        compareAtPrice?: unknown;
        stock?: unknown;
        imageUrl?: unknown;
        images?: unknown;
        featured?: unknown;
        flashDeal?: unknown;
        variants?: unknown;
        highlights?: unknown;
      };

      const title = String(body?.title || '').trim();
      const categoryId = String(body?.categoryId || '').trim();
      const sellerName = String(body?.sellerName || '').trim();
      const price = Number(body?.price);
      const stock = Number(body?.stock);

      if (!title || !categoryId || !sellerName) {
        res.status(400).json({
          error: 'Product title, categoryId, and sellerName are required.',
        });
        return;
      }

      if (!Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'Price must be a positive number.' });
        return;
      }

      if (!Number.isInteger(stock) || stock < 0) {
        res
          .status(400)
          .json({ error: 'Stock must be a non-negative integer.' });
        return;
      }

      let product!: Product;
      await syncStateToMysqlAfterMutation((db) => {
        const category = db.categories.find((c) => c.id === categoryId);
        if (!category) {
          throw new HttpError(400, 'Selected category does not exist.');
        }

        const rawImages: string[] = [];
        if (Array.isArray(body?.images)) {
          for (const item of body.images) {
            if (typeof item === 'string' && item.trim()) {
              rawImages.push(item.trim());
            }
          }
        }
        const primaryInput =
          typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';
        if (primaryInput && !rawImages.includes(primaryInput)) {
          rawImages.unshift(primaryInput);
        }
        if (rawImages.length === 0) {
          rawImages.push(category.imageUrl);
        }

        const dedupedImages = Array.from(new Set(rawImages)).slice(0, 10);
        for (const img of dedupedImages) {
          if (!isSafeProductImage(img)) {
            throw new HttpError(400, 'Invalid product image URL or upload.');
          }
        }
        const imageUrl = dedupedImages[0];

        const compareAtRaw =
          body?.compareAtPrice === null || body?.compareAtPrice === ''
            ? null
            : Number(body?.compareAtPrice);
        const compareAtPrice =
          compareAtRaw !== null &&
          Number.isFinite(compareAtRaw) &&
          compareAtRaw > price
            ? Number(compareAtRaw.toFixed(2))
            : null;

        const variants: ProductVariantGroup[] = Array.isArray(body?.variants)
          ? body.variants
              .filter(
                (v): v is { name: string; options: string[] } =>
                  Boolean(v) &&
                  typeof v.name === 'string' &&
                  Array.isArray(v.options) &&
                  v.options.length > 0
              )
              .map((v) => ({
                name: v.name.trim().slice(0, 40),
                options: v.options
                  .filter(
                    (o): o is string =>
                      typeof o === 'string' && Boolean(o.trim())
                  )
                  .map((o) => o.trim().slice(0, 50)),
              }))
          : [];

        const highlights = Array.isArray(body?.highlights)
          ? body.highlights
              .filter(
                (h): h is string => typeof h === 'string' && Boolean(h.trim())
              )
              .map((h) => h.trim().slice(0, 140))
          : [];

        const now = new Date().toISOString();
        product = {
          id: `prod-${crypto.randomUUID().slice(0, 8)}`,
          sku:
            String(body?.sku || '')
              .trim()
              .toUpperCase()
              .slice(0, 24) ||
            `SKU-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          title: title.slice(0, 140),
          slug: `${slugify(title)}-${crypto.randomBytes(2).toString('hex')}`,
          description: String(body?.description || '').trim().slice(0, 1000),
          categoryId: category.id,
          categoryName: category.name,
          categorySlug: category.slug,
          sellerName: sellerName.slice(0, 80),
          price: Number(price.toFixed(2)),
          compareAtPrice,
          stock,
          imageUrl,
          images: dedupedImages,
          featured: Boolean(body?.featured),
          flashDeal: Boolean(body?.flashDeal),
          variants,
          highlights,
          createdAt: now,
          updatedAt: now,
        };

        db.products.unshift(product);
      });

      res.status(201).json({ data: product });
    })
  );

  app.patch(
    '/api/admin/products/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const body = req.body as Record<string, unknown>;
      let updatedProduct!: Product;

      await syncStateToMysqlAfterMutation((db) => {
        const product = db.products.find((p) => p.id === idParam);
        if (!product) {
          throw new HttpError(404, 'Product not found.');
        }

        if (typeof body.title === 'string' && body.title.trim()) {
          product.title = body.title.trim().slice(0, 140);
        }
        if (typeof body.sku === 'string' && body.sku.trim()) {
          product.sku = body.sku.trim().toUpperCase().slice(0, 24);
        }
        if (typeof body.description === 'string') {
          product.description = body.description.trim().slice(0, 1000);
        }
        if (typeof body.sellerName === 'string' && body.sellerName.trim()) {
          product.sellerName = body.sellerName.trim().slice(0, 80);
        }
        if (typeof body.categoryId === 'string' && body.categoryId.trim()) {
          const cat = db.categories.find((c) => c.id === body.categoryId);
          if (!cat) {
            throw new HttpError(400, 'Selected category does not exist.');
          }
          product.categoryId = cat.id;
          product.categoryName = cat.name;
          product.categorySlug = cat.slug;
        }
        if (body.price !== undefined) {
          const price = Number(body.price);
          if (!Number.isFinite(price) || price <= 0) {
            throw new HttpError(400, 'Price must be a positive number.');
          }
          product.price = Number(price.toFixed(2));
        }
        if (body.compareAtPrice !== undefined) {
          if (body.compareAtPrice === null || body.compareAtPrice === '') {
            product.compareAtPrice = null;
          } else {
            const cap = Number(body.compareAtPrice);
            product.compareAtPrice =
              Number.isFinite(cap) && cap > product.price
                ? Number(cap.toFixed(2))
                : null;
          }
        }
        if (body.stock !== undefined) {
          const stock = Number(body.stock);
          if (!Number.isInteger(stock) || stock < 0) {
            throw new HttpError(400, 'Stock must be a non-negative integer.');
          }
          product.stock = stock;
        }
        if (Array.isArray(body.images)) {
          const cleaned = Array.from(
            new Set(
              body.images
                .filter(
                  (img): img is string =>
                    typeof img === 'string' && Boolean(img.trim())
                )
                .map((img) => img.trim())
            )
          ).slice(0, 10);
          if (cleaned.length === 0) {
            throw new HttpError(
              400,
              'At least one product image is required.'
            );
          }
          for (const img of cleaned) {
            if (!isSafeProductImage(img)) {
              throw new HttpError(400, 'Invalid product image URL or upload.');
            }
          }
          product.images = cleaned;
          product.imageUrl = cleaned[0];
        } else if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
          const nextUrl = body.imageUrl.trim();
          if (!isSafeProductImage(nextUrl)) {
            throw new HttpError(400, 'Invalid product image URL.');
          }
          product.imageUrl = nextUrl;
          const existing = Array.isArray(product.images) ? product.images : [];
          product.images = [
            nextUrl,
            ...existing.filter((u) => u !== nextUrl),
          ].slice(0, 10);
        }
        if (typeof body.featured === 'boolean') {
          product.featured = body.featured;
        }
        if (typeof body.flashDeal === 'boolean') {
          product.flashDeal = body.flashDeal;
        }
        if (Array.isArray(body.highlights)) {
          product.highlights = body.highlights
            .filter(
              (h): h is string => typeof h === 'string' && Boolean(h.trim())
            )
            .map((h) => h.trim().slice(0, 140));
        }

        product.updatedAt = new Date().toISOString();
        updatedProduct = product;
      });

      res.json({ data: updatedProduct });
    })
  );

  app.delete(
    '/api/admin/products/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      await syncStateToMysqlAfterMutation((db) => {
        const idx = db.products.findIndex((p) => p.id === idParam);
        if (idx === -1) {
          throw new HttpError(404, 'Product not found.');
        }
        db.products.splice(idx, 1);
        if (Array.isArray(db.storeConfig.latestProductIds)) {
          db.storeConfig.latestProductIds =
            db.storeConfig.latestProductIds.filter((id) => id !== idParam);
        }
      });
      res.json({ deleted: true, id: idParam });
    })
  );

  // Admin Site Settings & Store Config
  app.get(
    '/api/admin/site-settings',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      res.json({
        data: storeConfigToSiteSettings(db.storeConfig),
        storeConfig: db.storeConfig,
      });
    })
  );

  const handleUpdateSiteSettings = asyncHandler(
    async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;

      const primaryColor = body.primary_color ?? body.accentColor;
      if (typeof primaryColor === 'string' && !isSafeColor(primaryColor)) {
        res.status(400).json({ error: 'Invalid primary color hex code.' });
        return;
      }
      const secondaryColor = body.secondary_color ?? body.secondaryColor;
      if (
        typeof secondaryColor === 'string' &&
        secondaryColor.trim() &&
        !isSafeColor(secondaryColor)
      ) {
        res.status(400).json({ error: 'Invalid secondary color hex code.' });
        return;
      }

      const logoUrl = body.logo_url ?? body.logoUrl;
      if (
        typeof logoUrl === 'string' &&
        logoUrl.trim() &&
        !isSafeImageUrl(logoUrl)
      ) {
        res.status(400).json({ error: 'Invalid logo image URL.' });
        return;
      }

      const faviconUrl = body.favicon_url ?? body.faviconUrl;
      if (
        typeof faviconUrl === 'string' &&
        faviconUrl.trim() &&
        !isSafeImageUrl(faviconUrl)
      ) {
        res.status(400).json({ error: 'Invalid favicon image URL.' });
        return;
      }

      if (typeof body.saleSectionTitle === 'string' && !body.saleSectionTitle.trim()) {
        res.status(400).json({ error: 'Sale section title cannot be empty.' });
        return;
      }
      if (typeof body.latestSectionTitle === 'string' && !body.latestSectionTitle.trim()) {
        res
          .status(400)
          .json({ error: 'Latest collection title cannot be empty.' });
        return;
      }

      const result = await updateStoreAndSiteSettings(body);
      if (req.path === '/admin/store-config') {
        res.json({ data: result.storeConfig });
      } else {
        res.json({
          data: result.site_settings,
          storeConfig: result.storeConfig,
        });
      }
    }
  );

  app.patch('/api/admin/site-settings', requireAdmin, handleUpdateSiteSettings);
  app.patch('/api/admin/store-config', requireAdmin, handleUpdateSiteSettings);

  // Admin Media Upload & Library CRUD
  app.post(
    '/api/admin/upload',
    requireAdmin,
    (req: Request, res: Response, next: NextFunction) => {
      uploadMiddleware.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message =
            err instanceof Error ? err.message : 'File upload failed.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    asyncHandler(async (req: Request, res: Response) => {
      if (!req.file) {
        res
          .status(400)
          .json({ error: 'Please select an image file to upload.' });
        return;
      }
      const altText =
        typeof req.body?.alt_text === 'string' ? req.body.alt_text.trim() : '';
      const asset = await saveUploadedImage(req.file, altText);
      await addMediaAsset(asset);
      res.status(201).json({ data: asset });
    })
  );

  app.get(
    '/api/admin/media',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      res.json({ data: db.mediaLibrary, total: db.mediaLibrary.length });
    })
  );

  app.patch(
    '/api/admin/media/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id || '').trim();
      const altText = String(
        (req.body as { alt_text?: unknown })?.alt_text ?? ''
      ).trim();
      const updated = await updateMediaAsset(id, altText);
      if (!updated) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }
      res.json({ data: updated });
    })
  );

  app.delete(
    '/api/admin/media/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id || '').trim();
      const removed = await deleteMediaAsset(id);
      if (!removed) {
        res.status(404).json({ error: 'Media asset not found.' });
        return;
      }
      deleteLocalUploadIfOwned(removed.file_url);
      res.json({ deleted: true, id });
    })
  );

  // Admin CMS Page Sections CRUD
  app.get(
    '/api/admin/page-sections',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      const sorted = [...db.pageSections].sort(
        (a, b) => a.display_order - b.display_order
      );
      res.json({ data: sorted, total: sorted.length });
    })
  );

  app.post(
    '/api/admin/page-sections',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const sectionKey = String(body?.section_key || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .slice(0, 64);
      const title = String(body?.title || '').trim();

      if (!sectionKey) {
        res.status(400).json({ error: 'section_key is required.' });
        return;
      }

      const imageUrl = String(body?.image_url || '').trim();
      if (imageUrl && !isSafeProductImage(imageUrl)) {
        res.status(400).json({ error: 'Invalid desktop image URL.' });
        return;
      }
      const mobileImageUrl = String(body?.mobile_image_url || '').trim();
      if (mobileImageUrl && !isSafeProductImage(mobileImageUrl)) {
        res.status(400).json({ error: 'Invalid mobile image URL.' });
        return;
      }
      const buttonLink = String(body?.button_link || '').trim();
      if (buttonLink && !isSafeNavigationUrl(buttonLink)) {
        res.status(400).json({ error: 'Invalid button link URL.' });
        return;
      }

      const db = await getAllSiteData();
      const created = await createPageSection({
        section_key: sectionKey,
        title: title.slice(0, 200),
        subtitle: String(body?.subtitle || '').trim().slice(0, 255),
        description: String(body?.description || '').trim().slice(0, 2000),
        button_text: String(body?.button_text || '').trim().slice(0, 80),
        button_link: buttonLink.slice(0, 255),
        image_url: imageUrl.slice(0, 512),
        mobile_image_url: mobileImageUrl.slice(0, 512),
        display_order:
          typeof body?.display_order === 'number' &&
          Number.isFinite(body.display_order)
            ? body.display_order
            : db.pageSections.length + 1,
        is_active: body?.is_active !== false,
      });

      res.status(201).json({ data: created });
    })
  );

  app.patch(
    '/api/admin/page-sections/reorder',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as { ids?: unknown };
      if (!Array.isArray(body?.ids)) {
        res.status(400).json({ error: 'ids array is required.' });
        return;
      }
      const ids = body.ids.filter(
        (id): id is string => typeof id === 'string' && Boolean(id.trim())
      );
      for (let i = 0; i < ids.length; i++) {
        await updatePageSection(ids[i], { display_order: i + 1 });
      }
      const db = await getAllSiteData();
      res.json({
        data: [...db.pageSections].sort(
          (a, b) => a.display_order - b.display_order
        ),
      });
    })
  );

  app.patch(
    '/api/admin/page-sections/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id || '').trim();
      const body = req.body as Record<string, unknown>;

      if (
        typeof body.image_url === 'string' &&
        body.image_url.trim() &&
        !isSafeProductImage(body.image_url)
      ) {
        res.status(400).json({ error: 'Invalid desktop image URL.' });
        return;
      }
      if (
        typeof body.mobile_image_url === 'string' &&
        body.mobile_image_url.trim() &&
        !isSafeProductImage(body.mobile_image_url)
      ) {
        res.status(400).json({ error: 'Invalid mobile image URL.' });
        return;
      }
      if (
        typeof body.button_link === 'string' &&
        body.button_link.trim() &&
        !isSafeNavigationUrl(body.button_link)
      ) {
        res.status(400).json({ error: 'Invalid button link URL.' });
        return;
      }

      const patch: Partial<PageSection> = {};
      if (typeof body.section_key === 'string' && body.section_key.trim()) {
        patch.section_key = body.section_key
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '_');
      }
      if (typeof body.title === 'string') patch.title = body.title;
      if (typeof body.subtitle === 'string') patch.subtitle = body.subtitle;
      if (typeof body.description === 'string')
        patch.description = body.description;
      if (typeof body.button_text === 'string')
        patch.button_text = body.button_text;
      if (typeof body.button_link === 'string')
        patch.button_link = body.button_link;
      if (typeof body.image_url === 'string') patch.image_url = body.image_url;
      if (typeof body.mobile_image_url === 'string')
        patch.mobile_image_url = body.mobile_image_url;
      if (typeof body.display_order === 'number')
        patch.display_order = body.display_order;
      if (typeof body.is_active === 'boolean') patch.is_active = body.is_active;

      const updated = await updatePageSection(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Page section not found.' });
        return;
      }
      res.json({ data: updated });
    })
  );

  app.delete(
    '/api/admin/page-sections/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id || '').trim();
      const deleted = await deletePageSection(id);
      if (!deleted) {
        res.status(404).json({ error: 'Page section not found.' });
        return;
      }
      res.json({ deleted: true, id });
    })
  );

  // Admin Navigation Links CRUD
  app.get(
    '/api/admin/navigation-links',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const db = await getAllSiteData();
      const sorted = [...db.navigationLinks].sort(
        (a, b) => a.display_order - b.display_order
      );
      res.json({ data: sorted, total: sorted.length });
    })
  );

  app.post(
    '/api/admin/navigation-links',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const location = body?.menu_location;
      if (
        location !== 'header' &&
        location !== 'footer_col_1' &&
        location !== 'footer_col_2'
      ) {
        res.status(400).json({
          error: 'menu_location must be header, footer_col_1, or footer_col_2.',
        });
        return;
      }
      const label = String(body?.label || '').trim();
      const url = String(body?.url || '').trim();
      if (!label) {
        res.status(400).json({ error: 'Link label is required.' });
        return;
      }
      if (!isSafeNavigationUrl(url)) {
        res.status(400).json({
          error: 'Link URL must start with /, #, http://, or https://.',
        });
        return;
      }

      const db = await getAllSiteData();
      const siblingCount = db.navigationLinks.filter(
        (l) => l.menu_location === location
      ).length;

      const created = await createNavigationLink({
        menu_location: location as MenuLocation,
        label: label.slice(0, 80),
        url: url.slice(0, 255),
        display_order:
          typeof body?.display_order === 'number' &&
          Number.isFinite(body.display_order)
            ? body.display_order
            : siblingCount + 1,
        is_active: body?.is_active !== false,
      });

      res.status(201).json({ data: created });
    })
  );

  app.patch(
    '/api/admin/navigation-links/reorder',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as { ids?: unknown };
      if (!Array.isArray(body?.ids)) {
        res.status(400).json({ error: 'ids array is required.' });
        return;
      }
      const ids = body.ids.filter(
        (id): id is string => typeof id === 'string' && Boolean(id.trim())
      );
      for (let i = 0; i < ids.length; i++) {
        await updateNavigationLink(ids[i], { display_order: i + 1 });
      }
      const db = await getAllSiteData();
      res.json({
        data: [...db.navigationLinks].sort(
          (a, b) => a.display_order - b.display_order
        ),
      });
    })
  );

  app.patch(
    '/api/admin/navigation-links/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id || '').trim();
      const body = req.body as Record<string, unknown>;
      if (
        typeof body.url === 'string' &&
        body.url.trim() &&
        !isSafeNavigationUrl(body.url)
      ) {
        res.status(400).json({
          error: 'Link URL must start with /, #, http://, or https://.',
        });
        return;
      }
      const updated = await updateNavigationLink(id, {
        ...(body.menu_location === 'header' ||
        body.menu_location === 'footer_col_1' ||
        body.menu_location === 'footer_col_2'
          ? { menu_location: body.menu_location }
          : {}),
        ...(typeof body.label === 'string' ? { label: body.label } : {}),
        ...(typeof body.url === 'string' ? { url: body.url } : {}),
        ...(typeof body.display_order === 'number'
          ? { display_order: body.display_order }
          : {}),
        ...(typeof body.is_active === 'boolean'
          ? { is_active: body.is_active }
          : {}),
      });
      if (!updated) {
        res.status(404).json({ error: 'Navigation link not found.' });
        return;
      }
      res.json({ data: updated });
    })
  );

  app.delete(
    '/api/admin/navigation-links/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params.id || '').trim();
      const deleted = await deleteNavigationLink(id);
      if (!deleted) {
        res.status(404).json({ error: 'Navigation link not found.' });
        return;
      }
      res.json({ deleted: true, id });
    })
  );

  // Admin Website Banners (Hero Slides) CRUD & Reorder -> backed by page_sections (hero_banner)
  app.post(
    '/api/admin/banners',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const eyebrow = String(body?.eyebrow || '').trim().slice(0, 80);
      const title = String(body?.title || '').trim();
      const subtitle = String(body?.subtitle || '').trim().slice(0, 240);
      const ctaLabel =
        String(body?.ctaLabel || '').trim().slice(0, 40) || 'Shop Now';
      const targetCategory = String(body?.targetCategory || '').trim() || 'all';
      const imageUrl = String(body?.imageUrl || '').trim();

      if (!title || title.length < 2) {
        res.status(400).json({
          error: 'Banner title is required (at least 2 characters).',
        });
        return;
      }
      if (!imageUrl || !isSafeProductImage(imageUrl)) {
        res.status(400).json({
          error: 'Please provide a valid banner image URL or upload.',
        });
        return;
      }

      const db = await getAllSiteData();
      const validTarget =
        targetCategory === 'all' ||
        db.categories.some((c) => c.slug === targetCategory)
          ? targetCategory
          : db.categories[0]?.slug || 'all';

      const heroCount = db.pageSections.filter(
        (s) => s.section_key === 'hero_banner'
      ).length;

      const created = await createPageSection({
        section_key: 'hero_banner',
        title: title.slice(0, 120),
        subtitle: eyebrow,
        description: subtitle,
        button_text: ctaLabel,
        button_link: validTarget === 'all' ? '/catalog' : `/catalog/${validTarget}`,
        image_url: imageUrl,
        mobile_image_url: imageUrl,
        display_order: heroCount + 1,
        is_active: true,
      });

      const refreshed = await getAllSiteData();
      const heroSlides = pageSectionsToHeroSlides(refreshed.pageSections);
      const slide: HeroSlide = heroSlides.find((s) => s.id === created.id) || {
        id: created.id,
        eyebrow,
        title: created.title,
        subtitle,
        ctaLabel,
        targetCategory: validTarget,
        imageUrl,
      };
      res.status(201).json({ data: slide, heroSlides });
    })
  );

  app.patch(
    '/api/admin/banners/reorder',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as { ids?: unknown };
      if (!Array.isArray(body?.ids)) {
        res.status(400).json({ error: 'ids array is required.' });
        return;
      }
      const ids = body.ids.filter(
        (id): id is string => typeof id === 'string' && Boolean(id.trim())
      );
      for (let i = 0; i < ids.length; i++) {
        await updatePageSection(ids[i], { display_order: i + 1 });
      }
      const refreshed = await getAllSiteData();
      res.json({ data: pageSectionsToHeroSlides(refreshed.pageSections) });
    })
  );

  app.patch(
    '/api/admin/banners/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const db = await getAllSiteData();
      const existingSection = db.pageSections.find(
        (s) => s.id === idParam && s.section_key === 'hero_banner'
      );
      if (!existingSection) {
        res.status(404).json({ error: 'Banner not found.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const patch: Partial<PageSection> = {};

      if (typeof body.eyebrow === 'string') {
        patch.subtitle = body.eyebrow.trim().slice(0, 80);
      }
      if (typeof body.title === 'string') {
        const trimmed = body.title.trim();
        if (trimmed.length < 2) {
          res.status(400).json({
            error: 'Banner title must be at least 2 characters.',
          });
          return;
        }
        patch.title = trimmed.slice(0, 120);
      }
      if (typeof body.subtitle === 'string') {
        patch.description = body.subtitle.trim().slice(0, 240);
      }
      if (typeof body.ctaLabel === 'string') {
        const trimmed = body.ctaLabel.trim();
        if (!trimmed) {
          res.status(400).json({ error: 'CTA button label cannot be empty.' });
          return;
        }
        patch.button_text = trimmed.slice(0, 40);
      }
      if (
        typeof body.targetCategory === 'string' &&
        body.targetCategory.trim()
      ) {
        const nextCat = body.targetCategory.trim();
        if (nextCat === 'all' || db.categories.some((c) => c.slug === nextCat)) {
          patch.button_link =
            nextCat === 'all' ? '/catalog' : `/catalog/${nextCat}`;
        }
      }
      if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
        const nextImg = body.imageUrl.trim();
        if (!isSafeProductImage(nextImg)) {
          res.status(400).json({
            error: 'Invalid banner image URL or upload.',
          });
          return;
        }
        patch.image_url = nextImg;
      }

      await updatePageSection(idParam, patch);
      const refreshed = await getAllSiteData();
      const heroSlides = pageSectionsToHeroSlides(refreshed.pageSections);
      const slide = heroSlides.find((s) => s.id === idParam);
      res.json({ data: slide, heroSlides });
    })
  );

  app.delete(
    '/api/admin/banners/:id',
    requireAdmin,
    asyncHandler(async (req: Request, res: Response) => {
      const idParam = String(req.params.id || '').trim();
      const deleted = await deletePageSection(idParam);
      if (!deleted) {
        res.status(404).json({ error: 'Banner not found.' });
        return;
      }
      const refreshed = await getAllSiteData();
      res.json({
        deleted: true,
        id: idParam,
        heroSlides: pageSectionsToHeroSlides(refreshed.pageSections),
      });
    })
  );

  app.post(
    '/api/admin/reset-seed',
    requireAdmin,
    asyncHandler(async (_req: Request, res: Response) => {
      const seeded = createSeedData();
      await syncStateToMysqlAfterMutation((db) => {
        db.storeConfig = seeded.storeConfig;
        db.pageSections = seeded.pageSections;
        db.mediaLibrary = seeded.mediaLibrary;
        db.navigationLinks = seeded.navigationLinks;
        db.categories = seeded.categories;
        db.products = seeded.products;
        db.orders = seeded.orders;
        db.reviews = seeded.reviews;
      });
      await updateStoreAndSiteSettings(seeded.storeConfig);
      res.json({ reset: true, storeConfig: seeded.storeConfig });
    })
  );

  // Express JSON error handler for async routes & HttpErrors
  app.use(
    (err: unknown, req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        if (err instanceof HttpError) {
          res.status(err.status).json({ error: err.message });
          return;
        }
        console.error('API Error:', err);
        res.status(500).json({ error: 'Internal server error.' });
        return;
      }
      next(err);
    }
  );

  // Ensure API 404s return clean JSON rather than HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ---------------------------------------------------------------------------
  // 3. Vite Dev Middleware / Static Production Assets
  // ---------------------------------------------------------------------------
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexPath);
      } else {
        res
          .status(404)
          .send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `TechAiMart server running on http://0.0.0.0:${PORT} (storage: ${
        isMysqlEnabled() ? 'MySQL' : 'Local JSON'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
