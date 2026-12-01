import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import type { CartItem } from './components/CartDrawer';
import { CatalogPage, type CatalogFilter } from './components/CatalogPage';
import { CategoriesPage } from './components/CategoriesPage';
import { ContactPage } from './components/ContactPage';
import { FavoritesPage } from './components/FavoritesPage';
import { LoginPage } from './components/LoginPage';
import { ProductDetailsPage } from './components/ProductDetailsPage';
import { ProfilePage } from './components/ProfilePage';
import { StorefrontLayout } from './components/StorefrontLayout';
import { StorefrontView } from './components/StorefrontView';
import { TrackOrderPage } from './components/TrackOrderPage';
import { api } from './lib/api';
import {
  applyTheme,
  getAccentTextColor,
  getInitialTheme,
  type ThemeMode,
} from './lib/theme';
import type {
  Category,
  CustomerUser,
  NavigationLink,
  PageSection,
  Product,
  ProfileSection,
  StoreConfig,
} from './shared/types';

type AppRoute =
  | { page: 'home' }
  | { page: 'categories' }
  | { page: 'favorites' }
  | { page: 'catalog'; filter: CatalogFilter }
  | { page: 'product'; productKey: string }
  | { page: 'track-order'; orderNumber?: string; contact?: string }
  | { page: 'contact' }
  | { page: 'login' }
  | { page: 'profile'; section: ProfileSection }
  | { page: 'admin' };

function parseLocation(): AppRoute {
  if (typeof window === 'undefined') return { page: 'home' };
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);

  if (path === '/admin' || path.startsWith('/admin/')) {
    return { page: 'admin' };
  }
  if (path === '/categories' || path === '/categories/') {
    return { page: 'categories' };
  }
  if (path === '/favorites' || path === '/favorites/') {
    return { page: 'favorites' };
  }
  if (path === '/track-order' || path === '/track-order/') {
    return {
      page: 'track-order',
      orderNumber: params.get('order') || undefined,
      contact: params.get('contact') || undefined,
    };
  }
  if (path === '/contact' || path === '/contact/') {
    return { page: 'contact' };
  }
  if (path === '/login' || path === '/login/') {
    return { page: 'login' };
  }
  if (path === '/profile' || path === '/profile/') {
    return { page: 'profile', section: 'account' };
  }
  if (path.startsWith('/profile/')) {
    const seg = path.slice('/profile/'.length).replace(/\/+$/, '');
    const validSections: ProfileSection[] = [
      'account',
      'address',
      'orders',
      'refunds',
      'wallet',
    ];
    const section = validSections.includes(seg as ProfileSection)
      ? (seg as ProfileSection)
      : 'account';
    return { page: 'profile', section };
  }
  if (path.startsWith('/products/')) {
    const key = decodeURIComponent(path.slice('/products/'.length)).replace(
      /\/+$/,
      ''
    );
    if (key) {
      return { page: 'product', productKey: key };
    }
  }
  if (path === '/catalog' || path === '/catalog/') {
    const seller = params.get('seller');
    if (seller) {
      return { page: 'catalog', filter: { type: 'seller', sellerName: seller } };
    }
    const q = params.get('q');
    if (q) {
      return { page: 'catalog', filter: { type: 'search', query: q } };
    }
    return { page: 'catalog', filter: { type: 'all' } };
  }
  if (path.startsWith('/catalog/')) {
    const segment = decodeURIComponent(path.slice('/catalog/'.length)).replace(
      /\/+$/,
      ''
    );
    if (segment === 'featured') {
      return { page: 'catalog', filter: { type: 'featured' } };
    }
    if (segment === 'deals') {
      return { page: 'catalog', filter: { type: 'deals' } };
    }
    if (segment) {
      return {
        page: 'catalog',
        filter: { type: 'category', slug: segment },
      };
    }
  }
  const queryQ = params.get('q');
  if (queryQ) {
    return { page: 'catalog', filter: { type: 'search', query: queryQ } };
  }
  const queryCategory = params.get('category');
  if (queryCategory && queryCategory !== 'all') {
    return {
      page: 'catalog',
      filter: { type: 'category', slug: queryCategory },
    };
  }

  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseLocation());
  const [storeConfig, setStoreConfig] = useState<StoreConfig | null>(null);
  const [pageSections, setPageSections] = useState<PageSection[]>([]);
  const [navigationLinks, setNavigationLinks] = useState<NavigationLink[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') || '';
  });

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<CustomerUser | null>(null);
  const [orderVersion, setOrderVersion] = useState(0);
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] =
    useState(false);
  const [pendingFavoriteAction, setPendingFavoriteAction] = useState<{
    productId: string | null;
    returnPath: string;
  } | null>(null);
  const [cartInitialStep, setCartInitialStep] = useState<'cart' | 'checkout'>(
    'cart'
  );
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  useEffect(() => {
    applyTheme(theme);
    if (typeof document !== 'undefined' && storeConfig) {
      document.documentElement.style.setProperty(
        '--store-accent-text',
        getAccentTextColor(storeConfig.accentColor, theme)
      );
    }
  }, [theme, storeConfig]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      setError(null);
      const [configRes, cats] = await Promise.all([
        api.getConfig(),
        api.getCategories(),
      ]);
      const cfg = configRes.storeConfig;
      setStoreConfig(cfg);
      setPageSections(configRes.page_sections || []);
      setNavigationLinks(configRes.navigation_links || []);
      setCategories(cats);
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty(
          '--store-accent',
          cfg.accentColor
        );
        if (cfg.secondaryColor) {
          document.documentElement.style.setProperty(
            '--store-secondary',
            cfg.secondaryColor
          );
        }
        document.title =
          cfg.metaTitle?.trim() || `${cfg.storeName} - Get Easily Product`;

        const metaDesc = cfg.metaDescription?.trim() || cfg.tagline;
        if (metaDesc) {
          let descTag = document.querySelector('meta[name="description"]');
          if (!descTag) {
            descTag = document.createElement('meta');
            descTag.setAttribute('name', 'description');
            document.head.appendChild(descTag);
          }
          descTag.setAttribute('content', metaDesc);
        }

        if (cfg.faviconUrl?.trim()) {
          let iconTag = document.querySelector(
            'link[rel="icon"]'
          ) as HTMLLinkElement | null;
          if (!iconTag) {
            iconTag = document.createElement('link');
            iconTag.rel = 'icon';
            document.head.appendChild(iconTag);
          }
          iconTag.href = cfg.faviconUrl.trim();
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to connect to store API.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocation());
      const q = new URLSearchParams(window.location.search).get('q') || '';
      setSearchInput(q);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushPath = (
    nextPath: string,
    nextRoute: AppRoute,
    options?: {
      preserveCheckoutRedirect?: boolean;
      preserveFavoriteRedirect?: boolean;
    }
  ) => {
    if (!options?.preserveCheckoutRedirect) {
      setPendingCheckoutAfterLogin(false);
    }
    if (!options?.preserveFavoriteRedirect) {
      setPendingFavoriteAction(null);
    }
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentFull !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0 });
  };

  const handleNavigateHome = () => {
    setSearchInput('');
    pushPath('/', { page: 'home' });
  };

  const handleNavigateCategories = () => {
    pushPath('/categories', { page: 'categories' });
  };

  const handleNavigateAllProducts = () => {
    pushPath('/catalog', { page: 'catalog', filter: { type: 'all' } });
  };

  const handleNavigateFeatured = () => {
    pushPath('/catalog/featured', {
      page: 'catalog',
      filter: { type: 'featured' },
    });
  };

  const handleNavigateDeals = () => {
    pushPath('/catalog/deals', {
      page: 'catalog',
      filter: { type: 'deals' },
    });
  };

  const handleNavigateCategoryPage = (slug: string) => {
    if (!slug || slug === 'all') {
      handleNavigateAllProducts();
      return;
    }
    pushPath(`/catalog/${encodeURIComponent(slug)}`, {
      page: 'catalog',
      filter: { type: 'category', slug },
    });
  };

  const handleNavigateSellerPage = (sellerName: string) => {
    pushPath(`/catalog?seller=${encodeURIComponent(sellerName)}`, {
      page: 'catalog',
      filter: { type: 'seller', sellerName },
    });
  };

  const handleSearchSubmit = (query: string) => {
    if (!query) {
      handleNavigateAllProducts();
      return;
    }
    pushPath(`/catalog?q=${encodeURIComponent(query)}`, {
      page: 'catalog',
      filter: { type: 'search', query },
    });
  };

  const handleNavigateProduct = (product: Product) => {
    pushPath(`/products/${encodeURIComponent(product.slug)}`, {
      page: 'product',
      productKey: product.slug,
    });
  };

  const handleNavigateTrackOrder = () => {
    pushPath('/track-order', { page: 'track-order' });
  };

  const handleNavigateContact = () => {
    pushPath('/contact', { page: 'contact' });
  };

  const handleNavigateFavorites = () => {
    pushPath('/favorites', { page: 'favorites' });
  };

  const handleRequireLoginForFavorite = (productId: string | null = null) => {
    const returnPath =
      typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '/';
    setPendingFavoriteAction({ productId, returnPath });
    pushPath(
      '/login',
      { page: 'login' },
      { preserveFavoriteRedirect: true }
    );
  };

  const handleToggleFavorite = async (productId: string) => {
    if (!currentUser || !customerToken) {
      handleRequireLoginForFavorite(productId);
      return;
    }

    const wasFavorited = favoriteIds.includes(productId);
    const optimistic = wasFavorited
      ? favoriteIds.filter((id) => id !== productId)
      : [...favoriteIds, productId];
    setFavoriteIds(optimistic);

    try {
      const updated = wasFavorited
        ? await api.removeCustomerFavorite(customerToken, productId)
        : await api.addCustomerFavorite(customerToken, productId);
      setFavoriteIds(updated);
      setCurrentUser((prev) => (prev ? { ...prev, favoriteIds: updated } : prev));
    } catch {
      setFavoriteIds(favoriteIds);
    }
  };

  const handleClearFavorites = async () => {
    if (!currentUser || !customerToken) {
      handleRequireLoginForFavorite(null);
      return;
    }
    const previous = favoriteIds;
    setFavoriteIds([]);
    try {
      await api.clearCustomerFavorites(customerToken);
      setCurrentUser((prev) => (prev ? { ...prev, favoriteIds: [] } : prev));
    } catch {
      setFavoriteIds(previous);
    }
  };

  const handleNavigateLogin = () => {
    if (currentUser && customerToken) {
      pushPath('/profile/account', { page: 'profile', section: 'account' });
      return;
    }
    pushPath('/login', { page: 'login' });
  };

  const handleNavigateProfileSection = (section: ProfileSection) => {
    if (!currentUser || !customerToken) {
      pushPath('/login', { page: 'login' });
      return;
    }
    pushPath(`/profile/${section}`, { page: 'profile', section });
  };

  const handleNavigateAdmin = () => {
    pushPath('/admin', { page: 'admin' });
  };

  const handleNavigateUrl = (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    if (/^https?:\/\//i.test(trimmed)) {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
      return;
    }
    if (trimmed.startsWith('/api/')) {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
      return;
    }
    if (trimmed === '/' || trimmed === '') {
      handleNavigateHome();
      return;
    }
    if (trimmed === '/categories' || trimmed === '/categories/') {
      handleNavigateCategories();
      return;
    }
    if (trimmed === '/favorites' || trimmed === '/favorites/') {
      handleNavigateFavorites();
      return;
    }
    if (trimmed === '/track-order' || trimmed === '/track-order/') {
      handleNavigateTrackOrder();
      return;
    }
    if (trimmed === '/contact' || trimmed === '/contact/') {
      handleNavigateContact();
      return;
    }
    if (trimmed === '/login' || trimmed === '/login/') {
      handleNavigateLogin();
      return;
    }
    if (trimmed === '/admin' || trimmed.startsWith('/admin/')) {
      handleNavigateAdmin();
      return;
    }
    if (trimmed === '/catalog' || trimmed === '/catalog/') {
      handleNavigateAllProducts();
      return;
    }
    if (trimmed === '/catalog/featured') {
      handleNavigateFeatured();
      return;
    }
    if (trimmed === '/catalog/deals') {
      handleNavigateDeals();
      return;
    }
    if (trimmed.startsWith('/catalog/')) {
      const slug = decodeURIComponent(trimmed.slice('/catalog/'.length)).replace(
        /\/+$/,
        ''
      );
      handleNavigateCategoryPage(slug || 'all');
      return;
    }
    if (trimmed.startsWith('/products/')) {
      const slug = decodeURIComponent(
        trimmed.slice('/products/'.length)
      ).replace(/\/+$/, '');
      if (slug) {
        pushPath(trimmed, { page: 'product', productKey: slug });
        return;
      }
    }
    if (trimmed.startsWith('/')) {
      window.history.pushState({}, '', trimmed);
      setRoute(parseLocation());
      window.scrollTo({ top: 0 });
    }
  };

  const handleRequireLoginForCheckout = () => {
    setPendingCheckoutAfterLogin(true);
    setCartInitialStep('cart');
    setCartOpen(false);
    pushPath('/login', { page: 'login' }, { preserveCheckoutRedirect: true });
  };

  const handleCustomerAuthenticated = async (
    token: string,
    user: CustomerUser
  ) => {
    setCustomerToken(token);
    setCurrentUser(user);
    const initialFavorites = Array.isArray(user.favoriteIds)
      ? user.favoriteIds
      : [];
    setFavoriteIds(initialFavorites);

    if (pendingCheckoutAfterLogin) {
      setPendingCheckoutAfterLogin(false);
      setPendingFavoriteAction(null);
      pushPath('/', { page: 'home' });
      setCartInitialStep('checkout');
      setCartOpen(true);
      return;
    }

    if (pendingFavoriteAction) {
      const { productId, returnPath } = pendingFavoriteAction;
      setPendingFavoriteAction(null);
      if (productId) {
        try {
          const updated = await api.addCustomerFavorite(token, productId);
          setFavoriteIds(updated);
          setCurrentUser((prev) =>
            prev ? { ...prev, favoriteIds: updated } : prev
          );
        } catch {
          // Keep existing favorites if add fails
        }
      }
      if (typeof window !== 'undefined' && returnPath && returnPath !== '/login') {
        window.history.pushState({}, '', returnPath);
        setRoute(parseLocation());
        window.scrollTo({ top: 0 });
        return;
      }
    }

    pushPath('/profile/account', { page: 'profile', section: 'account' });
  };

  const handleCustomerLogout = () => {
    setCustomerToken(null);
    setCurrentUser(null);
    setFavoriteIds([]);
    setPendingCheckoutAfterLogin(false);
    setPendingFavoriteAction(null);
    setCartInitialStep('cart');
    pushPath('/', { page: 'home' });
  };

  const handleAddToCart = (
    product: Product,
    quantity = 1,
    customOptions?: Record<string, string>
  ) => {
    if (product.stock <= 0) return;

    const resolvedOptions: Record<string, string> = {};
    if (customOptions) {
      Object.assign(resolvedOptions, customOptions);
    } else {
      for (const group of product.variants) {
        if (group.options.length > 0) {
          resolvedOptions[group.name] = group.options[0];
        }
      }
    }

    const optionKey = Object.entries(resolvedOptions)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('|');
    const itemKey = `${product.id}::${optionKey}`;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.key === itemKey);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((i) =>
          i.key === itemKey ? { ...i, quantity: nextQty } : i
        );
      }
      return [
        ...prev,
        {
          key: itemKey,
          product,
          quantity: Math.min(product.stock, quantity),
          selectedOptions: resolvedOptions,
        },
      ];
    });

    setAddedFeedbackId(product.id);
    window.setTimeout(() => {
      setAddedFeedbackId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  };

  const handleUpdateCartQty = (key: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) =>
        i.key === key
          ? { ...i, quantity: Math.min(i.product.stock, quantity) }
          : i
      )
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCartItems((prev) => prev.filter((i) => i.key !== key));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm font-medium text-slate-600 dark:text-slate-300">
        Loading storefront...
      </div>
    );
  }

  if (error || !storeConfig) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Storefront Unavailable
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
          {error || 'Unable to load store configuration from the API.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            loadBootstrap();
          }}
          className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (route.page === 'admin') {
    return (
      <AdminPanel
        storeConfig={storeConfig}
        categories={categories}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onRefreshStorefront={loadBootstrap}
        onNavigateStore={handleNavigateHome}
      />
    );
  }

  return (
    <StorefrontLayout
      storeConfig={storeConfig}
      pageSections={pageSections}
      navigationLinks={navigationLinks}
      categories={categories}
      cartItems={cartItems}
      favoriteCount={favoriteIds.length}
      cartOpen={cartOpen}
      cartInitialStep={cartInitialStep}
      searchInput={searchInput}
      currentUser={currentUser}
      customerToken={customerToken}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      onSearchInputChange={setSearchInput}
      onSearchSubmit={handleSearchSubmit}
      onSetCartOpen={(open) => {
        if (!open) {
          setCartInitialStep('cart');
        }
        setCartOpen(open);
      }}
      onUpdateCartQty={handleUpdateCartQty}
      onRemoveCartItem={handleRemoveCartItem}
      onClearCart={() => setCartItems([])}
      onOrderCreated={() => {
        loadBootstrap();
        setOrderVersion((v) => v + 1);
      }}
      onRequireLoginForCheckout={handleRequireLoginForCheckout}
      onNavigateHome={handleNavigateHome}
      onNavigateAllProducts={handleNavigateAllProducts}
      onNavigateFeatured={handleNavigateFeatured}
      onNavigateDeals={handleNavigateDeals}
      onNavigateCategoryPage={handleNavigateCategoryPage}
      onNavigateCategories={handleNavigateCategories}
      onNavigateFavorites={handleNavigateFavorites}
      onNavigateTrackOrder={handleNavigateTrackOrder}
      onNavigateContact={handleNavigateContact}
      onNavigateLogin={handleNavigateLogin}
      onNavigateProfileSection={handleNavigateProfileSection}
      onCustomerLogout={handleCustomerLogout}
      onNavigateAdmin={handleNavigateAdmin}
      onNavigateUrl={handleNavigateUrl}
    >
      {route.page === 'categories' ? (
        <CategoriesPage
          storeConfig={storeConfig}
          categories={categories}
          onSelectCategory={handleNavigateCategoryPage}
          onBackHome={handleNavigateHome}
        />
      ) : route.page === 'favorites' ? (
        <FavoritesPage
          storeConfig={storeConfig}
          isLoggedIn={Boolean(currentUser && customerToken)}
          favoriteIds={currentUser && customerToken ? favoriteIds : []}
          addedFeedbackId={addedFeedbackId}
          onRequireLogin={() => handleRequireLoginForFavorite(null)}
          onToggleFavorite={handleToggleFavorite}
          onClearFavorites={handleClearFavorites}
          onAddToCart={handleAddToCart}
          onNavigateProduct={handleNavigateProduct}
          onBrowseAllProducts={handleNavigateAllProducts}
          onBackHome={handleNavigateHome}
        />
      ) : route.page === 'catalog' ? (
        <CatalogPage
          filter={route.filter}
          storeConfig={storeConfig}
          categories={categories}
          addedFeedbackId={addedFeedbackId}
          favoriteIds={favoriteIds}
          onToggleFavorite={handleToggleFavorite}
          onAddToCart={handleAddToCart}
          onNavigateProduct={handleNavigateProduct}
          onBackHome={handleNavigateHome}
        />
      ) : route.page === 'product' ? (
        <ProductDetailsPage
          productIdOrSlug={route.productKey}
          storeConfig={storeConfig}
          favoriteIds={favoriteIds}
          currentUser={currentUser}
          customerToken={customerToken}
          orderVersion={orderVersion}
          onToggleFavorite={handleToggleFavorite}
          onAddToCart={handleAddToCart}
          onOpenCart={() => setCartOpen(true)}
          onNavigateProduct={handleNavigateProduct}
          onSelectCategory={handleNavigateCategoryPage}
          onNavigateLogin={handleNavigateLogin}
          onBackHome={handleNavigateHome}
        />
      ) : route.page === 'track-order' ? (
        <TrackOrderPage
          storeConfig={storeConfig}
          initialOrderNumber={route.orderNumber}
          initialContact={route.contact}
          onBackHome={handleNavigateHome}
          onBrowseAllProducts={handleNavigateAllProducts}
        />
      ) : route.page === 'contact' ? (
        <ContactPage
          storeConfig={storeConfig}
          currentUser={currentUser}
          onBackHome={handleNavigateHome}
          onNavigateTrackOrder={handleNavigateTrackOrder}
        />
      ) : route.page === 'login' ? (
        currentUser && customerToken ? (
          <ProfilePage
            storeConfig={storeConfig}
            user={currentUser}
            token={customerToken}
            activeSection="account"
            onSelectSection={handleNavigateProfileSection}
            onUserUpdated={setCurrentUser}
            onLogout={handleCustomerLogout}
            onTrackOrder={(orderNumber, contact) =>
              pushPath(
                `/track-order?order=${encodeURIComponent(orderNumber)}&contact=${encodeURIComponent(contact)}`,
                { page: 'track-order', orderNumber, contact }
              )
            }
            onBrowseProducts={handleNavigateAllProducts}
            onBackHome={handleNavigateHome}
          />
        ) : (
          <LoginPage
            storeConfig={storeConfig}
            redirectingToCheckout={pendingCheckoutAfterLogin}
            redirectingToFavorite={Boolean(pendingFavoriteAction)}
            onAuthenticated={handleCustomerAuthenticated}
            onBackHome={handleNavigateHome}
          />
        )
      ) : route.page === 'profile' ? (
        currentUser && customerToken ? (
          <ProfilePage
            storeConfig={storeConfig}
            user={currentUser}
            token={customerToken}
            activeSection={route.section}
            onSelectSection={handleNavigateProfileSection}
            onUserUpdated={setCurrentUser}
            onLogout={handleCustomerLogout}
            onTrackOrder={(orderNumber, contact) =>
              pushPath(
                `/track-order?order=${encodeURIComponent(orderNumber)}&contact=${encodeURIComponent(contact)}`,
                { page: 'track-order', orderNumber, contact }
              )
            }
            onBrowseProducts={handleNavigateAllProducts}
            onBackHome={handleNavigateHome}
          />
        ) : (
          <LoginPage
            storeConfig={storeConfig}
            redirectingToCheckout={pendingCheckoutAfterLogin}
            redirectingToFavorite={Boolean(pendingFavoriteAction)}
            onAuthenticated={handleCustomerAuthenticated}
            onBackHome={handleNavigateHome}
          />
        )
      ) : (
        <StorefrontView
          storeConfig={storeConfig}
          pageSections={pageSections}
          categories={categories}
          addedFeedbackId={addedFeedbackId}
          favoriteIds={favoriteIds}
          onToggleFavorite={handleToggleFavorite}
          onAddToCart={handleAddToCart}
          onNavigateProduct={handleNavigateProduct}
          onNavigateCategoryPage={handleNavigateCategoryPage}
          onNavigateAllProducts={handleNavigateAllProducts}
          onNavigateDeals={handleNavigateDeals}
          onNavigateCategories={handleNavigateCategories}
          onNavigateUrl={handleNavigateUrl}
        />
      )}
    </StorefrontLayout>
  );
}
