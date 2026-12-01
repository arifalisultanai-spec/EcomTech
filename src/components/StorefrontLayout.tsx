import {
  ChevronDown,
  Heart,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { ThemeMode } from '../lib/theme';
import type {
  Category,
  CustomerUser,
  NavigationLink,
  Order,
  PageSection,
  ProfileSection,
  StoreConfig,
} from '../shared/types';
import { CartDrawer, type CartItem } from './CartDrawer';

interface StorefrontLayoutProps {
  storeConfig: StoreConfig;
  pageSections?: PageSection[];
  navigationLinks?: NavigationLink[];
  categories: Category[];
  cartItems: CartItem[];
  favoriteCount: number;
  cartOpen: boolean;
  cartInitialStep?: 'cart' | 'checkout';
  searchInput: string;
  currentUser: CustomerUser | null;
  customerToken: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSearchInputChange: (val: string) => void;
  onSearchSubmit: (query: string) => void;
  onSetCartOpen: (open: boolean) => void;
  onUpdateCartQty: (key: string, quantity: number) => void;
  onRemoveCartItem: (key: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
  onRequireLoginForCheckout: () => void;
  onNavigateHome: () => void;
  onNavigateAllProducts: () => void;
  onNavigateFeatured: () => void;
  onNavigateDeals: () => void;
  onNavigateCategoryPage: (slug: string) => void;
  onNavigateCategories: () => void;
  onNavigateFavorites: () => void;
  onNavigateTrackOrder: () => void;
  onNavigateContact: () => void;
  onNavigateLogin: () => void;
  onNavigateProfileSection: (section: ProfileSection) => void;
  onCustomerLogout: () => void;
  onNavigateAdmin: () => void;
  onNavigateUrl?: (url: string) => void;
  children: ReactNode;
}

export function StorefrontLayout({
  storeConfig,
  pageSections = [],
  navigationLinks = [],
  categories,
  cartItems,
  favoriteCount,
  cartOpen,
  cartInitialStep = 'cart',
  searchInput,
  currentUser,
  customerToken,
  theme,
  onToggleTheme,
  onSearchInputChange,
  onSearchSubmit,
  onSetCartOpen,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onOrderCreated,
  onRequireLoginForCheckout,
  onNavigateHome,
  onNavigateAllProducts,
  onNavigateFeatured,
  onNavigateDeals,
  onNavigateCategoryPage,
  onNavigateCategories,
  onNavigateFavorites,
  onNavigateTrackOrder,
  onNavigateContact,
  onNavigateLogin,
  onNavigateProfileSection,
  onCustomerLogout,
  onNavigateAdmin,
  onNavigateUrl,
  children,
}: StorefrontLayoutProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [categoriesDropdownOpen, setCategoriesDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const profileDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.avatarUrl]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setCategoriesDropdownOpen(false);
      }
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(e.target as Node)
      ) {
        setProfileDropdownOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoriesDropdownOpen(false);
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchInput.trim());
  };

  const handleDropdownAction = (fn: () => void) => {
    setCategoriesDropdownOpen(false);
    fn();
  };

  const handleProfileDropdownAction = (section: ProfileSection) => {
    setProfileDropdownOpen(false);
    onNavigateProfileSection(section);
  };

  const handleNavigateTarget = (url: string) => {
    if (onNavigateUrl) {
      onNavigateUrl(url);
      return;
    }
    if (url === '/') onNavigateHome();
    else if (url === '/categories') onNavigateCategories();
    else if (url === '/catalog') onNavigateAllProducts();
    else if (url === '/catalog/deals') onNavigateDeals();
    else if (url === '/catalog/featured') onNavigateFeatured();
    else if (url === '/track-order') onNavigateTrackOrder();
    else if (url === '/contact') onNavigateContact();
    else if (url === '/admin') onNavigateAdmin();
    else if (url === '/login') onNavigateLogin();
    else if (/^https?:\/\//i.test(url) || url.startsWith('/api/')) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const hasCmsSections = pageSections.length > 0;
  const promoSection = pageSections.find(
    (s) => s.section_key === 'promo_strip'
  );
  const announcementText = hasCmsSections
    ? promoSection?.title || ''
    : storeConfig.announcementText;

  const headerLinks = navigationLinks.filter(
    (l) => l.menu_location === 'header' && l.is_active
  );
  const footerCol1Links = navigationLinks.filter(
    (l) => l.menu_location === 'footer_col_1' && l.is_active
  );
  const footerCol2Links = navigationLinks.filter(
    (l) => l.menu_location === 'footer_col_2' && l.is_active
  );

  const footerTextSection = pageSections.find(
    (s) => s.section_key === 'footer_text'
  );
  const footerCopyText =
    footerTextSection?.title ||
    '© 2024 Easily buy sites. All Rights Reserved. | Designed & Developed By TechAiMart';
  const footerLinkLabel = footerTextSection?.button_text || 'TechAiMart';
  const rawFooterLinkUrl =
    footerTextSection?.button_link || 'https://techaimart.com';
  const safeFooterLinkUrl =
    /^https?:\/\//i.test(rawFooterLinkUrl) || rawFooterLinkUrl.startsWith('/')
      ? rawFooterLinkUrl
      : 'https://techaimart.com';
  const footerSplitIdx =
    footerLinkLabel && footerCopyText.includes(footerLinkLabel)
      ? footerCopyText.lastIndexOf(footerLinkLabel)
      : -1;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Slim Dismissible Announcement Bar */}
      {!bannerDismissed && announcementText && (
        <div className="bg-slate-900 dark:bg-slate-900 dark:border-b dark:border-slate-800 text-slate-100 text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="w-5 hidden sm:block" aria-hidden="true" />
            <p className="text-center font-medium truncate">
              {announcementText}
            </p>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="text-slate-400 hover:text-white p-0.5 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sticky 3-Zone Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark & Optional Logo */}
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {storeConfig.logoUrl && (
              <img
                src={storeConfig.logoUrl}
                alt={storeConfig.storeName}
                className="h-8 w-auto max-w-[140px] object-contain"
              />
            )}
            <span>{storeConfig.logoText}</span>
          </button>

            {/* Zone 2: Search + Clean Nav Links with Categories Dropdown */}
            <div className="flex-1 flex items-center justify-center gap-5 xl:gap-6 max-w-4xl">
              <form
                onSubmit={handleFormSubmit}
                className="relative flex-1 max-w-xs xl:max-w-sm"
                role="search"
              >
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => onSearchInputChange(e.target.value)}
                  placeholder="Search products, categories, or sellers..."
                  aria-label="Search catalog"
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-transparent focus:bg-white dark:focus:bg-slate-800 focus:border-slate-300 dark:focus:border-slate-600 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none transition-colors"
                />
              </form>

              <nav
                aria-label="Primary"
                className="flex items-center gap-4 xl:gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="hidden lg:inline-block hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Home
                </button>

                {/* Categories Dropdown Menu */}
                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={categoriesDropdownOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      setCategoriesDropdownOpen((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 py-1"
                  >
                    <span>Categories</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        categoriesDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {categoriesDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-2 w-60 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg py-2 z-50"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleDropdownAction(onNavigateCategories)}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        All Categories
                      </button>

                      <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />
                      <div className="px-4 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                        Collections
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleDropdownAction(onNavigateFeatured)}
                        className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        Featured
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() =>
                          handleDropdownAction(onNavigateAllProducts)
                        }
                        className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        All Products
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleDropdownAction(onNavigateDeals)}
                        className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        Flash Deals
                      </button>

                      <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />
                      <div className="px-4 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                        Departments
                      </div>

                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          role="menuitem"
                          onClick={() =>
                            handleDropdownAction(() =>
                              onNavigateCategoryPage(cat.slug)
                            )
                          }
                          className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white truncate"
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

              {headerLinks.length > 0 ? (
                headerLinks
                  .filter((l) => l.url !== '/' && l.url !== '/categories')
                  .map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => handleNavigateTarget(link.url)}
                      className="hidden lg:inline-block hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      {link.label}
                    </button>
                  ))
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onNavigateDeals}
                    className="hidden lg:inline-block hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Deals
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateTrackOrder}
                    className="hidden lg:inline-block hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Track Order
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateContact}
                    className="hidden lg:inline-block hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Contact Us
                  </button>
                </>
              )}
              {currentUser ? (
                <div ref={profileDropdownRef} className="hidden md:block relative">
                  <button
                    type="button"
                    aria-expanded={profileDropdownOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      setCategoriesDropdownOpen(false);
                      setProfileDropdownOpen((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 py-1"
                  >
                    <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {currentUser.avatarUrl && !avatarFailed ? (
                        <img
                          src={currentUser.avatarUrl}
                          alt={currentUser.fullName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span>My Profile</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        profileDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {profileDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg py-2 z-50"
                    >
                      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 mb-1 flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                          {currentUser.avatarUrl && !avatarFailed ? (
                            <img
                              src={currentUser.avatarUrl}
                              alt={currentUser.fullName}
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarFailed(true)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {currentUser.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {currentUser.email}
                          </div>
                        </div>
                      </div>
                      {(
                        [
                          { id: 'account', label: 'Account' },
                          { id: 'address', label: 'Address' },
                          { id: 'orders', label: 'Orders' },
                          { id: 'refunds', label: 'Refunds' },
                          { id: 'wallet', label: 'Wallet' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitem"
                          onClick={() => handleProfileDropdownAction(item.id)}
                          className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        >
                          {item.label}
                        </button>
                      ))}
                      <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onCustomerLogout();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="hidden md:inline-block hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Login
                </button>
              )}
            </nav>
          </div>

          {/* Zone 3: Theme Toggle, Favorites & Shopping Cart */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              title={
                theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              className="h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
              <span className="hidden xl:inline text-xs font-semibold">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={onNavigateFavorites}
              aria-label={`Favorite items (${favoriteCount})`}
              className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 hover:border-slate-300 dark:hover:border-slate-600 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Heart
                className={`w-4 h-4 ${
                  favoriteCount > 0 ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
              <span className="tabular-nums text-xs font-semibold">
                {favoriteCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSetCartOpen(true)}
              className="h-10 px-4 rounded-lg text-sm font-semibold text-white flex items-center gap-2 transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
              style={{ backgroundColor: storeConfig.accentColor }}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart</span>
              <span className="tabular-nums font-mono text-xs opacity-90">
                ({totalCartCount})
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Multi-Column White-Label Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              {storeConfig.storeName}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              {storeConfig.tagline}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Storefront</div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              {footerCol1Links.length > 0 ? (
                footerCol1Links.map((link) => (
                  <li key={link.id}>
                    {link.url.startsWith('/api/') ||
                    /^https?:\/\//i.test(link.url) ? (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-slate-900 dark:hover:text-white"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleNavigateTarget(link.url)}
                        className="hover:text-slate-900 dark:hover:text-white"
                      >
                        {link.label}
                      </button>
                    )}
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={onNavigateAllProducts}
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      All Products
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onNavigateCategories}
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      All Categories
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onNavigateDeals}
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      Flash Deals
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onNavigateTrackOrder}
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      Track an Order
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onNavigateContact}
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      Contact Us
                    </button>
                  </li>
                </>
              )}
              <li>
                <button
                  type="button"
                  onClick={
                    currentUser
                      ? () => onNavigateProfileSection('account')
                      : onNavigateLogin
                  }
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  {currentUser ? 'My Profile' : 'Login'}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Management &amp; API
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              {footerCol2Links.length > 0 ? (
                footerCol2Links.map((link) => (
                  <li key={link.id}>
                    {link.url.startsWith('/api/') ||
                    /^https?:\/\//i.test(link.url) ? (
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-slate-900 dark:hover:text-white"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleNavigateTarget(link.url)}
                        className="hover:text-slate-900 dark:hover:text-white"
                      >
                        {link.label}
                      </button>
                    )}
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={onNavigateAdmin}
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      Admin Console (/admin)
                    </button>
                  </li>
                  <li>
                    <a
                      href="/api/health"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      REST API Health (/api/health)
                    </a>
                  </li>
                  <li>
                    <a
                      href="/api/config"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-slate-900 dark:hover:text-white"
                    >
                      Unified App Config (/api/config)
                    </a>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Contact</div>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <div>{storeConfig.contactEmail}</div>
              <div>{storeConfig.contactPhone}</div>
              <div>{storeConfig.supportAddress}</div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 py-5 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-center text-center text-slate-600 dark:text-slate-400">
            <span className="text-sm font-medium">
              {footerSplitIdx >= 0 ? (
                <>
                  {footerCopyText.slice(0, footerSplitIdx)}
                  <a
                    href={safeFooterLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold hover:underline underline-offset-4"
                    style={{ color: 'var(--store-accent-text)' }}
                  >
                    {footerLinkLabel}
                  </a>
                  {footerCopyText.slice(footerSplitIdx + footerLinkLabel.length)}
                </>
              ) : (
                <>
                  {footerCopyText}{' '}
                  {footerLinkLabel && (
                    <a
                      href={safeFooterLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold hover:underline underline-offset-4"
                      style={{ color: 'var(--store-accent-text)' }}
                    >
                      {footerLinkLabel}
                    </a>
                  )}
                </>
              )}
            </span>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        currencySymbol={storeConfig.currencySymbol}
        currencyCode={storeConfig.currencyCode}
        freeShippingThreshold={storeConfig.freeShippingThreshold}
        accentColor={storeConfig.accentColor}
        currentUser={currentUser}
        customerToken={customerToken}
        initialStep={cartInitialStep}
        onClose={() => onSetCartOpen(false)}
        onUpdateQty={onUpdateCartQty}
        onRemoveItem={onRemoveCartItem}
        onClearCart={onClearCart}
        onOrderCreated={onOrderCreated}
        onRequireLoginForCheckout={onRequireLoginForCheckout}
      />
    </div>
  );
}
