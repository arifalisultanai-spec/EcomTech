import type {
  AdminDashboardData,
  AdminManagedUser,
  Category,
  ContactMessage,
  CustomerUser,
  HeroSlide,
  MediaAsset,
  MenuLocation,
  NavigationLink,
  Order,
  OrderStatus,
  PageSection,
  PaginationMeta,
  PaymentMethod,
  Product,
  ProductReview,
  ProductReviewSummary,
  PublicConfigPayload,
  RefundRequest,
  SiteSettings,
  SortOption,
  StoreConfig,
  WalletTransaction,
} from '../shared/types';

export interface ProductsQuery {
  q?: string;
  category?: string;
  seller?: string;
  sort?: SortOption;
  page?: number;
  limit?: number;
  featured?: boolean;
  flashDeal?: boolean;
  latest?: boolean;
}

export interface ProductsResponse {
  data: Product[];
  pagination: PaginationMeta;
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  envPasscodeConfigured: boolean;
  authenticated: boolean;
  hasApiKey: boolean;
}

async function requestJson<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, options);
  const text = await res.text();
  let parsed: unknown = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`Unexpected server response (${res.status})`);
    }
  }

  if (!res.ok) {
    const errMsg =
      parsed &&
      typeof parsed === 'object' &&
      'error' in parsed &&
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  getHealth: () =>
    requestJson<{
      status: string;
      timestamp: string;
      version: string;
      counts: { categories: number; products: number; orders: number };
    }>('/api/health'),

  getConfig: () => requestJson<PublicConfigPayload>('/api/config'),

  getStoreConfig: () =>
    requestJson<{ data: StoreConfig }>('/api/store-config').then((r) => r.data),

  getCategories: () =>
    requestJson<{ data: Category[]; total: number }>('/api/categories').then(
      (r) => r.data
    ),

  getAdminCategories: (token: string) =>
    requestJson<{ data: Category[]; total: number }>('/api/admin/categories', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  getProducts: (query: ProductsQuery = {}) => {
    const params = new URLSearchParams();
    if (query.q) params.set('q', query.q);
    if (query.category && query.category !== 'all') {
      params.set('category', query.category);
    }
    if (query.seller) params.set('seller', query.seller);
    if (query.sort) params.set('sort', query.sort);
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    if (query.featured) params.set('featured', 'true');
    if (query.flashDeal) params.set('flashDeal', 'true');
    if (query.latest) params.set('latest', 'true');
    const qs = params.toString();
    return requestJson<ProductsResponse>(
      `/api/products${qs ? `?${qs}` : ''}`
    );
  },

  getProductById: (id: string) =>
    requestJson<{ data: Product }>(
      `/api/products/${encodeURIComponent(id)}`
    ).then((r) => r.data),

  getProductReviews: (idOrSlug: string, customerToken?: string | null) =>
    requestJson<{
      data: ProductReview[];
      summary: ProductReviewSummary;
      canReview: boolean;
    }>(`/api/products/${encodeURIComponent(idOrSlug)}/reviews`, {
      headers: customerToken
        ? { Authorization: `Bearer ${customerToken}` }
        : undefined,
    }),

  submitProductReview: (
    idOrSlug: string,
    payload: {
      authorName: string;
      rating: 1 | 2 | 3 | 4 | 5;
      title: string;
      comment: string;
    },
    customerToken?: string | null
  ) =>
    requestJson<{ data: ProductReview; summary: ProductReviewSummary }>(
      `/api/products/${encodeURIComponent(idOrSlug)}/reviews`,
      {
        method: 'POST',
        headers: authHeaders(customerToken || null),
        body: JSON.stringify(payload),
      }
    ),

  createOrder: (
    payload: {
      source?: 'web' | 'android';
      paymentMethod: PaymentMethod;
      customer: {
        fullName: string;
        email: string;
        phone: string;
        address: string;
        city: string;
        postalCode: string;
      };
      items: Array<{
        productId: string;
        quantity: number;
        selectedOptions: Record<string, string>;
      }>;
      notes?: string;
    },
    customerToken?: string | null
  ) =>
    requestJson<{ data: Order }>('/api/orders', {
      method: 'POST',
      headers: authHeaders(customerToken || null),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  // Customer Auth & Profile
  registerCustomer: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
    city?: string;
    postalCode?: string;
  }) =>
    requestJson<{ token: string; expiresAt: number; user: CustomerUser }>(
      '/api/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    ),

  loginCustomer: (email: string, password: string) =>
    requestJson<{ token: string; expiresAt: number; user: CustomerUser }>(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      }
    ),

  getCustomerProfile: (token: string) =>
    requestJson<{ data: CustomerUser }>('/api/auth/me', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  updateCustomerProfile: (
    token: string,
    payload: Partial<
      Pick<
        CustomerUser,
        'fullName' | 'phone' | 'address' | 'city' | 'postalCode' | 'avatarUrl'
      >
    >
  ) =>
    requestJson<{ data: CustomerUser }>('/api/auth/profile', {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  getCustomerOrders: (token: string) =>
    requestJson<{ data: Order[] }>('/api/auth/orders', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  changeCustomerPassword: (
    token: string,
    currentPassword: string,
    newPassword: string
  ) =>
    requestJson<{ updated: boolean }>('/api/auth/password', {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getCustomerRefunds: (token: string) =>
    requestJson<{ data: RefundRequest[] }>('/api/auth/refunds', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  requestCustomerRefund: (
    token: string,
    payload: {
      orderId: string;
      reason: string;
      destination: 'Original Payment Method' | 'TechAiMart Wallet';
    }
  ) =>
    requestJson<{ data: RefundRequest; user: CustomerUser }>(
      '/api/auth/refunds',
      {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ),

  getCustomerWallet: (token: string) =>
    requestJson<{
      data: { balance: number; transactions: WalletTransaction[] };
    }>('/api/auth/wallet', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  topUpCustomerWallet: (
    token: string,
    payload: { amount: number; method: 'Card' | 'UPI' }
  ) =>
    requestJson<{
      data: {
        balance: number;
        transaction: WalletTransaction;
        user: CustomerUser;
      };
    }>('/api/auth/wallet/topup', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  getCustomerFavorites: (token: string) =>
    requestJson<{ data: string[] }>('/api/auth/favorites', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  addCustomerFavorite: (token: string, productId: string) =>
    requestJson<{ data: string[] }>(
      `/api/auth/favorites/${encodeURIComponent(productId)}`,
      {
        method: 'POST',
        headers: authHeaders(token),
      }
    ).then((r) => r.data),

  removeCustomerFavorite: (token: string, productId: string) =>
    requestJson<{ data: string[] }>(
      `/api/auth/favorites/${encodeURIComponent(productId)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ).then((r) => r.data),

  clearCustomerFavorites: (token: string) =>
    requestJson<{ data: string[] }>('/api/auth/favorites', {
      method: 'DELETE',
      headers: authHeaders(token),
    }).then((r) => r.data),

  trackOrder: (orderNumber: string, contact: string) =>
    requestJson<{
      data: {
        orderNumber: string;
        status: OrderStatus;
        paymentMethod: string;
        items: Order['items'];
        subtotal: number;
        shippingFee: number;
        total: number;
        createdAt: string;
        updatedAt: string;
      };
    }>(
      `/api/orders/track/${encodeURIComponent(orderNumber)}?contact=${encodeURIComponent(
        contact
      )}`
    ).then((r) => r.data),

  submitContactMessage: (payload: {
    fullName: string;
    email: string;
    subject: string;
    orderNumber?: string;
    message: string;
  }) =>
    requestJson<{ data: ContactMessage }>('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  // Admin Auth
  getAdminAuthStatus: (token: string | null) =>
    requestJson<AdminAuthStatus>('/api/admin/auth/status', {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }),

  setupAdminPassword: (password: string) =>
    requestJson<{ token: string; expiresAt: number }>(
      '/api/admin/auth/setup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      }
    ),

  loginAdmin: (password: string) =>
    requestJson<{ token: string; expiresAt: number }>(
      '/api/admin/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      }
    ),

  generateApiKey: (token: string) =>
    requestJson<{ apiKey: string; note: string }>('/api/admin/api-key', {
      method: 'POST',
      headers: authHeaders(token),
    }),

  getDashboard: (token: string) =>
    requestJson<{ data: AdminDashboardData }>('/api/admin/dashboard', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  getAdminUsers: (
    token: string,
    params: { q?: string; status?: 'all' | 'active' | 'suspended' } = {}
  ) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    const query = qs.toString();
    return requestJson<{ data: AdminManagedUser[]; total: number }>(
      `/api/admin/users${query ? `?${query}` : ''}`,
      { headers: authHeaders(token) }
    );
  },

  createAdminUser: (
    token: string,
    payload: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
      address?: string;
      city?: string;
      postalCode?: string;
      walletBalance?: number;
      status?: 'active' | 'suspended';
    }
  ) =>
    requestJson<{ data: AdminManagedUser }>('/api/admin/users', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  updateAdminUser: (
    token: string,
    id: string,
    payload: {
      fullName?: string;
      phone?: string;
      address?: string;
      city?: string;
      postalCode?: string;
      status?: 'active' | 'suspended';
      newPassword?: string;
      walletAdjustment?: number;
      walletNote?: string;
    }
  ) =>
    requestJson<{ data: AdminManagedUser }>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ).then((r) => r.data),

  deleteAdminUser: (token: string, id: string) =>
    requestJson<{ deleted: boolean; id: string }>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  getAdminOrders: (
    token: string,
    params: { status?: string; q?: string; page?: number; limit?: number } = {}
  ) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.q) qs.set('q', params.q);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return requestJson<{ data: Order[]; pagination: PaginationMeta }>(
      `/api/orders?${qs.toString()}`,
      { headers: authHeaders(token) }
    );
  },

  updateOrderStatus: (token: string, id: string, status: OrderStatus) =>
    requestJson<{ data: Order }>(
      `/api/orders/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ status }),
      }
    ).then((r) => r.data),

  createCategory: (
    token: string,
    payload: {
      name: string;
      slug?: string;
      description: string;
      imageUrl: string;
      icon_url?: string;
      banner_url?: string;
      displayOrder?: number;
      is_active?: boolean;
    }
  ) =>
    requestJson<{ data: Category }>('/api/admin/categories', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  updateCategory: (
    token: string,
    id: string,
    payload: Partial<Category>
  ) =>
    requestJson<{ data: Category }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ).then((r) => r.data),

  deleteCategory: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  createProduct: (
    token: string,
    payload: {
      sku: string;
      title: string;
      description: string;
      categoryId: string;
      sellerName: string;
      price: number;
      compareAtPrice: number | null;
      stock: number;
      imageUrl: string;
      images?: string[];
      featured: boolean;
      flashDeal: boolean;
      highlights?: string[];
      variants?: Array<{ name: string; options: string[] }>;
    }
  ) =>
    requestJson<{ data: Product }>('/api/admin/products', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  updateProduct: (
    token: string,
    id: string,
    payload: Partial<Product>
  ) =>
    requestJson<{ data: Product }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ).then((r) => r.data),

  deleteProduct: (token: string, id: string) =>
    requestJson<{ deleted: boolean }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  updateStoreConfig: (token: string, payload: Partial<StoreConfig>) =>
    requestJson<{ data: StoreConfig }>('/api/admin/store-config', {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  getSiteSettings: (token: string) =>
    requestJson<{ data: SiteSettings; storeConfig: StoreConfig }>(
      '/api/admin/site-settings',
      { headers: authHeaders(token) }
    ),

  updateSiteSettings: (
    token: string,
    payload: Partial<SiteSettings> & Partial<StoreConfig>
  ) =>
    requestJson<{ data: SiteSettings; storeConfig: StoreConfig }>(
      '/api/admin/site-settings',
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ),

  uploadMedia: async (
    token: string,
    file: File,
    altText?: string
  ): Promise<MediaAsset> => {
    const formData = new FormData();
    formData.append('file', file);
    if (altText && altText.trim()) {
      formData.append('alt_text', altText.trim());
    }
    const res = await requestJson<{ data: MediaAsset }>('/api/admin/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return res.data;
  },

  getMedia: (token: string) =>
    requestJson<{ data: MediaAsset[]; total: number }>('/api/admin/media', {
      headers: authHeaders(token),
    }).then((r) => r.data),

  updateMedia: (token: string, id: string, alt_text: string) =>
    requestJson<{ data: MediaAsset }>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ alt_text }),
      }
    ).then((r) => r.data),

  deleteMedia: (token: string, id: string) =>
    requestJson<{ deleted: boolean; id: string }>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  getPageSections: (token: string) =>
    requestJson<{ data: PageSection[]; total: number }>(
      '/api/admin/page-sections',
      { headers: authHeaders(token) }
    ).then((r) => r.data),

  createPageSection: (
    token: string,
    payload: Omit<PageSection, 'id' | 'created_at' | 'updated_at'>
  ) =>
    requestJson<{ data: PageSection }>('/api/admin/page-sections', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  updatePageSection: (
    token: string,
    id: string,
    payload: Partial<PageSection>
  ) =>
    requestJson<{ data: PageSection }>(
      `/api/admin/page-sections/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ).then((r) => r.data),

  reorderPageSections: (token: string, ids: string[]) =>
    requestJson<{ data: PageSection[] }>('/api/admin/page-sections/reorder', {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ ids }),
    }).then((r) => r.data),

  deletePageSection: (token: string, id: string) =>
    requestJson<{ deleted: boolean; id: string }>(
      `/api/admin/page-sections/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  getNavigationLinks: (token: string) =>
    requestJson<{ data: NavigationLink[]; total: number }>(
      '/api/admin/navigation-links',
      { headers: authHeaders(token) }
    ).then((r) => r.data),

  createNavigationLink: (
    token: string,
    payload: {
      menu_location: MenuLocation;
      label: string;
      url: string;
      display_order?: number;
      is_active?: boolean;
    }
  ) =>
    requestJson<{ data: NavigationLink }>('/api/admin/navigation-links', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => r.data),

  updateNavigationLink: (
    token: string,
    id: string,
    payload: Partial<NavigationLink>
  ) =>
    requestJson<{ data: NavigationLink }>(
      `/api/admin/navigation-links/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ).then((r) => r.data),

  reorderNavigationLinks: (token: string, ids: string[]) =>
    requestJson<{ data: NavigationLink[] }>(
      '/api/admin/navigation-links/reorder',
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ ids }),
      }
    ).then((r) => r.data),

  deleteNavigationLink: (token: string, id: string) =>
    requestJson<{ deleted: boolean; id: string }>(
      `/api/admin/navigation-links/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  createBanner: (
    token: string,
    payload: Omit<HeroSlide, 'id'>
  ) =>
    requestJson<{ data: HeroSlide; heroSlides: HeroSlide[] }>(
      '/api/admin/banners',
      {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ),

  updateBanner: (
    token: string,
    id: string,
    payload: Partial<Omit<HeroSlide, 'id'>>
  ) =>
    requestJson<{ data: HeroSlide; heroSlides: HeroSlide[] }>(
      `/api/admin/banners/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      }
    ),

  deleteBanner: (token: string, id: string) =>
    requestJson<{ deleted: boolean; id: string; heroSlides: HeroSlide[] }>(
      `/api/admin/banners/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      }
    ),

  reorderBanners: (token: string, ids: string[]) =>
    requestJson<{ data: HeroSlide[] }>('/api/admin/banners/reorder', {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ ids }),
    }).then((r) => r.data),

  resetSeedData: (token: string) =>
    requestJson<{ reset: boolean; storeConfig: StoreConfig }>(
      '/api/admin/reset-seed',
      {
        method: 'POST',
        headers: authHeaders(token),
      }
    ),
};
