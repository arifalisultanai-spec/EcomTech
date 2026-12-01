import {
  ArrowDown,
  ArrowUp,
  Ban,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FolderOpen,
  FolderTree,
  Image as ImageIcon,
  ImagePlus,
  Key,
  LayoutDashboard,
  LayoutTemplate,
  Link2,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Package,
  Palette,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { api, type AdminAuthStatus } from '../lib/api';
import type { ThemeMode } from '../lib/theme';
import { formatCurrency } from '../shared/currency';
import type {
  AdminDashboardData,
  AdminManagedUser,
  Category,
  HeroSlide,
  Order,
  OrderStatus,
  Product,
  StoreConfig,
} from '../shared/types';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminCmsTabs } from './AdminCmsTabs';
import {
  AdminProductModal,
  PRESET_STUDIO_IMAGES,
} from './AdminProductModal';
import { MediaPickerModal } from './MediaPickerModal';
import { SafeImage } from './SafeImage';

type AdminTab =
  | 'dashboard'
  | 'users'
  | 'banners'
  | 'products'
  | 'categories'
  | 'sales'
  | 'orders'
  | 'contact'
  | 'cms-general'
  | 'cms-sections'
  | 'cms-menus'
  | 'cms-media';

interface AdminPanelProps {
  storeConfig: StoreConfig;
  categories: Category[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onRefreshStorefront: () => Promise<void>;
  onNavigateStore: () => void;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const ACCENT_PRESETS = [
  { label: 'Indigo', hex: '#4338CA' },
  { label: 'Teal', hex: '#0F766E' },
  { label: 'Slate', hex: '#1E293B' },
  { label: 'Cobalt', hex: '#1D4ED8' },
  { label: 'Emerald', hex: '#047857' },
  { label: 'Crimson', hex: '#BE123C' },
];

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    case 'Shipped':
      return 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800';
    case 'Confirmed':
      return 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    case 'Cancelled':
      return 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800';
    case 'Pending':
    default:
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }
}

export function AdminPanel({
  storeConfig,
  categories,
  theme,
  onToggleTheme,
  onRefreshStorefront,
  onNavigateStore,
}: AdminPanelProps) {
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Dashboard
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);

  // Users
  const [users, setUsers] = useState<AdminManagedUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminManagedUser | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [usrFullName, setUsrFullName] = useState('');
  const [usrEmail, setUsrEmail] = useState('');
  const [usrPassword, setUsrPassword] = useState('');
  const [usrPhone, setUsrPhone] = useState('');
  const [usrAddress, setUsrAddress] = useState('');
  const [usrCity, setUsrCity] = useState('');
  const [usrPostalCode, setUsrPostalCode] = useState('');
  const [usrStatus, setUsrStatus] = useState<'active' | 'suspended'>('active');
  const [usrInitialWallet, setUsrInitialWallet] = useState('0');
  const [usrWalletOp, setUsrWalletOp] = useState<'credit' | 'debit'>('credit');
  const [usrWalletAdj, setUsrWalletAdj] = useState('');
  const [usrWalletNote, setUsrWalletNote] = useState('');
  const [usrSaving, setUsrSaving] = useState(false);
  const [usrError, setUsrError] = useState<string | null>(null);

  // Website Banners (Hero Slides)
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<HeroSlide | null>(null);
  const [confirmDeleteBannerId, setConfirmDeleteBannerId] = useState<string | null>(null);
  const [banEyebrow, setBanEyebrow] = useState('');
  const [banTitle, setBanTitle] = useState('');
  const [banSubtitle, setBanSubtitle] = useState('');
  const [banCtaLabel, setBanCtaLabel] = useState('');
  const [banTargetCategory, setBanTargetCategory] = useState('all');
  const [banImageUrl, setBanImageUrl] = useState(PRESET_STUDIO_IMAGES[6].url);
  const [banUrlInput, setBanUrlInput] = useState('');
  const [banSaving, setBanSaving] = useState(false);
  const [banUploadingImage, setBanUploadingImage] = useState(false);
  const [banError, setBanError] = useState<string | null>(null);
  const bannerFileInputRef = useRef<HTMLInputElement | null>(null);

  // Products
  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Categories
  const [adminCategories, setAdminCategories] = useState<Category[]>(categories);
  const [categorySearch, setCategorySearch] = useState('');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImageUrl, setCatImageUrl] = useState(PRESET_STUDIO_IMAGES[0].url);
  const [catOrder, setCatOrder] = useState('1');
  const [catIsActive, setCatIsActive] = useState(true);
  const [catUploadingImage, setCatUploadingImage] = useState(false);
  const categoryFileInputRef = useRef<HTMLInputElement | null>(null);

  // Add Sale & Latest Collection Sections
  const [saleTitle, setSaleTitle] = useState(
    storeConfig.saleSectionTitle || 'Sale UPTO 50% OFF'
  );
  const [saleSubtitle, setSaleSubtitle] = useState(
    storeConfig.saleSectionSubtitle ||
      'Limited-time markdowns up to 50% off on 8 selected items across the store.'
  );
  const [latestTitle, setLatestTitle] = useState(
    storeConfig.latestSectionTitle || 'Latest Collection'
  );
  const [latestSubtitle, setLatestSubtitle] = useState(
    storeConfig.latestSectionSubtitle ||
      'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.'
  );
  const [saleSelectedProductId, setSaleSelectedProductId] = useState('');
  const [saleCustomPrice, setSaleCustomPrice] = useState('');
  const [saleCustomCompareAt, setSaleCustomCompareAt] = useState('');
  const [saleProductFilter, setSaleProductFilter] = useState('');
  const [latestSelectedProductId, setLatestSelectedProductId] = useState('');
  const [latestProductFilter, setLatestProductFilter] = useState('');
  const [savingSaleHeading, setSavingSaleHeading] = useState(false);
  const [savingLatestHeading, setSavingLatestHeading] = useState(false);
  const [updatingSectionProduct, setUpdatingSectionProduct] = useState(false);

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Settings & White-Label Branding
  const [cfgStoreName, setCfgStoreName] = useState(storeConfig.storeName);
  const [cfgLogoText, setCfgLogoText] = useState(storeConfig.logoText);
  const [cfgTagline, setCfgTagline] = useState(storeConfig.tagline);
  const [cfgLogoUrl, setCfgLogoUrl] = useState(storeConfig.logoUrl || '');
  const [cfgFaviconUrl, setCfgFaviconUrl] = useState(
    storeConfig.faviconUrl || ''
  );
  const [cfgAccent, setCfgAccent] = useState(storeConfig.accentColor);
  const [cfgSecondaryColor, setCfgSecondaryColor] = useState(
    storeConfig.secondaryColor || '#0F172A'
  );
  const [cfgCurrencySymbol, setCfgCurrencySymbol] = useState(
    storeConfig.currencySymbol
  );
  const [cfgCurrencyCode, setCfgCurrencyCode] = useState(
    storeConfig.currencyCode
  );
  const [cfgThreshold, setCfgThreshold] = useState(
    String(storeConfig.freeShippingThreshold)
  );
  const [cfgAnnouncement, setCfgAnnouncement] = useState(
    storeConfig.announcementText
  );
  const [cfgEmail, setCfgEmail] = useState(storeConfig.contactEmail);
  const [cfgPhone, setCfgPhone] = useState(storeConfig.contactPhone);
  const [cfgWhatsapp, setCfgWhatsapp] = useState(
    storeConfig.whatsappNumber || storeConfig.contactPhone || ''
  );
  const [cfgAddress, setCfgAddress] = useState(storeConfig.supportAddress);
  const [cfgMetaTitle, setCfgMetaTitle] = useState(
    storeConfig.metaTitle || `${storeConfig.storeName} - Get Easily Product`
  );
  const [cfgMetaDescription, setCfgMetaDescription] = useState(
    storeConfig.metaDescription || storeConfig.tagline
  );
  const [uploadingBrandingTarget, setUploadingBrandingTarget] = useState<
    'logo' | 'favicon' | null
  >(null);
  const [pickerTarget, setPickerTarget] = useState<
    'logo' | 'favicon' | 'banner' | 'category' | null
  >(null);
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);
  const faviconFileInputRef = useRef<HTMLInputElement | null>(null);
  const [contactSectionTitle, setContactSectionTitle] = useState(
    storeConfig.contactSectionTitle || 'Customer Support'
  );
  const [contactSectionSubtitle, setContactSectionSubtitle] = useState(
    storeConfig.contactSectionSubtitle ||
      'Direct channels for order assistance, warranty claims, and general inquiries.'
  );
  const [contactEmailLabel, setContactEmailLabel] = useState(
    storeConfig.contactEmailLabel || 'Email Support'
  );
  const [contactEmailNote, setContactEmailNote] = useState(
    storeConfig.contactEmailNote || 'Typical reply within 1 business day.'
  );
  const [contactPhoneLabel, setContactPhoneLabel] = useState(
    storeConfig.contactPhoneLabel || 'Phone Line'
  );
  const [contactPhoneNote, setContactPhoneNote] = useState(
    storeConfig.contactPhoneNote || 'Speak directly with an order specialist.'
  );
  const [contactAddressLabel, setContactAddressLabel] = useState(
    storeConfig.contactAddressLabel || 'Headquarters & Returns'
  );
  const [contactHoursLabel, setContactHoursLabel] = useState(
    storeConfig.contactHoursLabel || 'Support Hours'
  );
  const [contactHoursValue, setContactHoursValue] = useState(
    storeConfig.contactHoursValue || 'Mon – Fri · 9:00 AM – 6:00 PM IST'
  );
  const [contactHoursNote, setContactHoursNote] = useState(
    storeConfig.contactHoursNote ||
      'Saturday inquiries answered first thing Monday.'
  );
  const [contactTrackPrompt, setContactTrackPrompt] = useState(
    storeConfig.contactTrackPrompt || 'Checking a shipment status?'
  );
  const [savingContact, setSavingContact] = useState(false);
  const [generatedApiKey, setGeneratedApiKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedBase, setCopiedBase] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  useEffect(() => {
    setCfgStoreName(storeConfig.storeName);
    setCfgLogoText(storeConfig.logoText);
    setCfgTagline(storeConfig.tagline);
    setCfgLogoUrl(storeConfig.logoUrl || '');
    setCfgFaviconUrl(storeConfig.faviconUrl || '');
    setCfgAccent(storeConfig.accentColor);
    setCfgSecondaryColor(storeConfig.secondaryColor || '#0F172A');
    setCfgCurrencySymbol(storeConfig.currencySymbol);
    setCfgCurrencyCode(storeConfig.currencyCode);
    setCfgThreshold(String(storeConfig.freeShippingThreshold));
    setCfgAnnouncement(storeConfig.announcementText);
    setCfgEmail(storeConfig.contactEmail);
    setCfgPhone(storeConfig.contactPhone);
    setCfgWhatsapp(storeConfig.whatsappNumber || storeConfig.contactPhone || '');
    setCfgAddress(storeConfig.supportAddress);
    setCfgMetaTitle(
      storeConfig.metaTitle || `${storeConfig.storeName} - Get Easily Product`
    );
    setCfgMetaDescription(storeConfig.metaDescription || storeConfig.tagline);
    setContactSectionTitle(
      storeConfig.contactSectionTitle || 'Customer Support'
    );
    setContactSectionSubtitle(
      storeConfig.contactSectionSubtitle ||
        'Direct channels for order assistance, warranty claims, and general inquiries.'
    );
    setContactEmailLabel(storeConfig.contactEmailLabel || 'Email Support');
    setContactEmailNote(
      storeConfig.contactEmailNote || 'Typical reply within 1 business day.'
    );
    setContactPhoneLabel(storeConfig.contactPhoneLabel || 'Phone Line');
    setContactPhoneNote(
      storeConfig.contactPhoneNote || 'Speak directly with an order specialist.'
    );
    setContactAddressLabel(
      storeConfig.contactAddressLabel || 'Headquarters & Returns'
    );
    setContactHoursLabel(storeConfig.contactHoursLabel || 'Support Hours');
    setContactHoursValue(
      storeConfig.contactHoursValue || 'Mon – Fri · 9:00 AM – 6:00 PM IST'
    );
    setContactHoursNote(
      storeConfig.contactHoursNote ||
        'Saturday inquiries answered first thing Monday.'
    );
    setContactTrackPrompt(
      storeConfig.contactTrackPrompt || 'Checking a shipment status?'
    );
    setSaleTitle(storeConfig.saleSectionTitle || 'Sale UPTO 50% OFF');
    setSaleSubtitle(
      storeConfig.saleSectionSubtitle ||
        'Limited-time markdowns up to 50% off on 8 selected items across the store.'
    );
    setLatestTitle(storeConfig.latestSectionTitle || 'Latest Collection');
    setLatestSubtitle(
      storeConfig.latestSectionSubtitle ||
        'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.'
    );
  }, [storeConfig]);

  useEffect(() => {
    let cancelled = false;
    setCheckingAuth(true);
    api
      .getAdminAuthStatus(token)
      .then((status) => {
        if (!cancelled) setAuthStatus(status);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthStatus({
            needsSetup: false,
            envPasscodeConfigured: false,
            authenticated: false,
            hasApiKey: false,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingAuth(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    try {
      const [dash, usersRes, prodRes, ordRes, catsRes] = await Promise.all([
        api.getDashboard(token),
        api.getAdminUsers(token),
        api.getProducts({ limit: 50, sort: 'newest' }),
        api.getAdminOrders(token, { limit: 50 }),
        api.getAdminCategories(token).catch(() => categories),
      ]);
      setDashboard(dash);
      setUsers(usersRes.data);
      setProducts(prodRes.data);
      setOrders(ordRes.data);
      setAdminCategories(catsRes);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Unauthorized')) {
        setToken(null);
      } else {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to load admin data.'
        );
      }
    }
  }, [token, categories, showNotice]);

  useEffect(() => {
    if (token && authStatus?.authenticated) {
      loadAdminData();
    }
  }, [token, authStatus?.authenticated, loadAdminData]);

  if (checkingAuth || !authStatus) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-600 dark:text-slate-400">
        Loading admin workspace...
      </div>
    );
  }

  if (!token || !authStatus.authenticated) {
    return (
      <AdminAuthGate
        storeName={storeConfig.storeName}
        accentColor={storeConfig.accentColor}
        authStatus={authStatus}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onAuthenticated={(newToken) => setToken(newToken)}
        onBackToStore={onNavigateStore}
      />
    );
  }

  const operationalItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'users', label: 'User', icon: Users },
    { id: 'banners', label: 'Website Banner', icon: ImageIcon },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'sales', label: 'Add Sale', icon: Tag },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'contact', label: 'ContactUs', icon: Mail },
  ];

  const cmsItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'cms-general', label: 'General & Branding', icon: Palette },
    { id: 'cms-sections', label: 'Banners & Page Text', icon: LayoutTemplate },
    { id: 'cms-menus', label: 'Menus & Footer', icon: Link2 },
    { id: 'cms-media', label: 'Media Library', icon: FolderOpen },
  ];

  const allNavItems = [...operationalItems, ...cmsItems];
  const effectiveCategories =
    adminCategories.length > 0 ? adminCategories : categories;

  const filteredUsers = users.filter((u) => {
    const matchesStatus =
      userStatusFilter === 'all' || u.status === userStatusFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      u.city.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const filteredProducts = products.filter((p) => {
    const matchesCat =
      productCatFilter === 'all' || p.categoryId === productCatFilter;
    const q = productSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.sellerName.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const filteredCategories = effectiveCategories.filter((c) => {
    const q = categorySearch.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    const matchesStatus =
      orderStatusFilter === 'All' || o.status === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customer.fullName.toLowerCase().includes(q) ||
      o.customer.email.toLowerCase().includes(q) ||
      o.customer.phone.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const handleSaveProduct = async (payload: {
    sku: string;
    title: string;
    description: string;
    categoryId: string;
    sellerName: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    imageUrl: string;
    images: string[];
    featured: boolean;
    flashDeal: boolean;
    highlights: string[];
  }) => {
    if (editingProduct) {
      await api.updateProduct(token, editingProduct.id, payload);
      showNotice('success', `Updated "${payload.title}".`);
    } else {
      await api.createProduct(token, payload);
      showNotice('success', `Created "${payload.title}".`);
    }
    await Promise.all([loadAdminData(), onRefreshStorefront()]);
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await api.deleteProduct(token, product.id);
      showNotice('success', `Deleted "${product.title}".`);
      await Promise.all([loadAdminData(), onRefreshStorefront()]);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete product.'
      );
    }
  };

  const openCategoryModal = (cat: Category | null) => {
    setEditingCategory(cat);
    if (cat) {
      setCatName(cat.name);
      setCatDesc(cat.description);
      setCatImageUrl(cat.imageUrl);
      setCatOrder(String(cat.displayOrder));
      setCatIsActive(cat.is_active !== false);
    } else {
      setCatName('');
      setCatDesc('');
      setCatImageUrl(PRESET_STUDIO_IMAGES[0].url);
      setCatOrder(String(effectiveCategories.length + 1));
      setCatIsActive(true);
    }
    setCatModalOpen(true);
  };

  const handleCategoryFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCatUploadingImage(true);
    try {
      const asset = await api.uploadMedia(
        token,
        file,
        catName.trim() || file.name.replace(/\.[^.]+$/, '')
      );
      setCatImageUrl(asset.file_url);
      showNotice('success', `Uploaded "${asset.file_name}" to Media Library.`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to upload category image.'
      );
    } finally {
      setCatUploadingImage(false);
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await api.updateCategory(token, editingCategory.id, {
          name: catName.trim(),
          description: catDesc.trim(),
          imageUrl: catImageUrl.trim(),
          displayOrder: Number(catOrder) || 1,
          is_active: catIsActive,
        });
        showNotice('success', `Updated category "${catName}".`);
      } else {
        await api.createCategory(token, {
          name: catName.trim(),
          description: catDesc.trim(),
          imageUrl: catImageUrl.trim(),
          displayOrder: Number(catOrder) || effectiveCategories.length + 1,
          is_active: catIsActive,
        });
        showNotice('success', `Created category "${catName}".`);
      }
      setCatModalOpen(false);
      await Promise.all([loadAdminData(), onRefreshStorefront()]);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to save category.'
      );
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await api.deleteCategory(token, cat.id);
      showNotice('success', `Deleted category "${cat.name}".`);
      await Promise.all([loadAdminData(), onRefreshStorefront()]);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete category.'
      );
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const updated = await api.updateOrderStatus(token, orderId, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(updated);
      }
      const dash = await api.getDashboard(token);
      setDashboard(dash);
      showNotice(
        'success',
        `Order ${updated.orderNumber} updated to ${status}.`
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to update order status.'
      );
    }
  };

  const handleBrandingFileUpload = async (
    target: 'logo' | 'favicon',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingBrandingTarget(target);
    try {
      const asset = await api.uploadMedia(
        token,
        file,
        `${cfgStoreName || 'store'} ${target}`
      );
      if (target === 'logo') {
        setCfgLogoUrl(asset.file_url);
      } else {
        setCfgFaviconUrl(asset.file_url);
      }
      showNotice('success', `Uploaded ${target} image to Media Library.`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : `Unable to upload ${target}.`
      );
    } finally {
      setUploadingBrandingTarget(null);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSiteSettings(token, {
        site_name: cfgStoreName.trim(),
        logo_text: cfgLogoText.trim(),
        tagline: cfgTagline.trim(),
        logo_url: cfgLogoUrl.trim(),
        favicon_url: cfgFaviconUrl.trim(),
        primary_color: cfgAccent,
        secondary_color: cfgSecondaryColor,
        currency_symbol: cfgCurrencySymbol.trim(),
        currency_code: cfgCurrencyCode.trim().toUpperCase(),
        free_shipping_threshold: Number(cfgThreshold) || 0,
        announcement_text: cfgAnnouncement.trim(),
        support_email: cfgEmail.trim(),
        support_phone: cfgPhone.trim(),
        whatsapp_number: cfgWhatsapp.trim(),
        address: cfgAddress.trim(),
        meta_title: cfgMetaTitle.trim(),
        meta_description: cfgMetaDescription.trim(),
      });
      await onRefreshStorefront();
      showNotice(
        'success',
        'General branding, theme, SEO, and store settings saved.'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to save settings.'
      );
    }
  };

  const handleSaveContactUs = async (e: FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      await api.updateStoreConfig(token, {
        contactSectionTitle: contactSectionTitle.trim() || 'Customer Support',
        contactSectionSubtitle: contactSectionSubtitle.trim(),
        contactEmailLabel: contactEmailLabel.trim() || 'Email Support',
        contactEmail: cfgEmail.trim(),
        contactEmailNote: contactEmailNote.trim(),
        contactPhoneLabel: contactPhoneLabel.trim() || 'Phone Line',
        contactPhone: cfgPhone.trim(),
        contactPhoneNote: contactPhoneNote.trim(),
        contactAddressLabel:
          contactAddressLabel.trim() || 'Headquarters & Returns',
        supportAddress: cfgAddress.trim(),
        contactHoursLabel: contactHoursLabel.trim() || 'Support Hours',
        contactHoursValue: contactHoursValue.trim(),
        contactHoursNote: contactHoursNote.trim(),
        contactTrackPrompt: contactTrackPrompt.trim(),
      });
      await onRefreshStorefront();
      showNotice('success', 'Contact Us page details updated.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'Unable to save Contact Us details.'
      );
    } finally {
      setSavingContact(false);
    }
  };

  const handleGenerateApiKey = async () => {
    try {
      const res = await api.generateApiKey(token);
      setGeneratedApiKey(res.apiKey);
      const status = await api.getAdminAuthStatus(token);
      setAuthStatus(status);
      showNotice('success', 'New Android API key generated.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to generate API key.'
      );
    }
  };

  const openUserModal = (user: AdminManagedUser | null) => {
    setEditingUser(user);
    setUsrError(null);
    if (user) {
      setUsrFullName(user.fullName);
      setUsrEmail(user.email);
      setUsrPassword('');
      setUsrPhone(user.phone);
      setUsrAddress(user.address);
      setUsrCity(user.city);
      setUsrPostalCode(user.postalCode);
      setUsrStatus(user.status);
      setUsrInitialWallet(String(user.walletBalance));
      setUsrWalletOp('credit');
      setUsrWalletAdj('');
      setUsrWalletNote('');
    } else {
      setUsrFullName('');
      setUsrEmail('');
      setUsrPassword('');
      setUsrPhone('');
      setUsrAddress('');
      setUsrCity('');
      setUsrPostalCode('');
      setUsrStatus('active');
      setUsrInitialWallet('0');
      setUsrWalletOp('credit');
      setUsrWalletAdj('');
      setUsrWalletNote('');
    }
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    setUsrError(null);
    setUsrSaving(true);
    try {
      if (editingUser) {
        let walletAdjustment: number | undefined;
        if (usrWalletAdj.trim()) {
          const parsedAdj = Number(usrWalletAdj);
          if (!Number.isFinite(parsedAdj) || parsedAdj <= 0) {
            setUsrError('Wallet adjustment amount must be a positive number.');
            setUsrSaving(false);
            return;
          }
          walletAdjustment =
            usrWalletOp === 'debit' ? -parsedAdj : parsedAdj;
        }
        const updated = await api.updateAdminUser(token, editingUser.id, {
          fullName: usrFullName.trim(),
          phone: usrPhone.trim(),
          address: usrAddress.trim(),
          city: usrCity.trim(),
          postalCode: usrPostalCode.trim(),
          status: usrStatus,
          ...(usrPassword.trim() ? { newPassword: usrPassword.trim() } : {}),
          ...(walletAdjustment !== undefined
            ? {
                walletAdjustment,
                walletNote: usrWalletNote.trim() || undefined,
              }
            : {}),
        });
        setUsers((prev) =>
          prev.map((u) => (u.id === updated.id ? updated : u))
        );
        showNotice('success', `Updated user "${updated.fullName}".`);
      } else {
        const walletBalance = usrInitialWallet.trim()
          ? Number(usrInitialWallet)
          : 0;
        const created = await api.createAdminUser(token, {
          fullName: usrFullName.trim(),
          email: usrEmail.trim(),
          password: usrPassword,
          phone: usrPhone.trim(),
          address: usrAddress.trim(),
          city: usrCity.trim(),
          postalCode: usrPostalCode.trim(),
          status: usrStatus,
          walletBalance: Number.isFinite(walletBalance) ? walletBalance : 0,
        });
        setUsers((prev) => [created, ...prev]);
        showNotice('success', `Created user "${created.fullName}".`);
      }
      setUserModalOpen(false);
    } catch (err) {
      setUsrError(err instanceof Error ? err.message : 'Unable to save user.');
    } finally {
      setUsrSaving(false);
    }
  };

  const handleToggleUserStatus = async (user: AdminManagedUser) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      const updated = await api.updateAdminUser(token, user.id, {
        status: nextStatus,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showNotice(
        'success',
        `${updated.fullName} is now ${
          updated.status === 'active' ? 'Active' : 'Suspended'
        }.`
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to update user status.'
      );
    }
  };

  const handleDeleteUser = async (user: AdminManagedUser) => {
    try {
      await api.deleteAdminUser(token, user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setConfirmDeleteUserId(null);
      showNotice('success', `Deleted user "${user.fullName}".`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete user.'
      );
    }
  };

  const openBannerModal = (slide: HeroSlide | null) => {
    setEditingBanner(slide);
    setBanError(null);
    setBanUrlInput('');
    if (slide) {
      setBanEyebrow(slide.eyebrow);
      setBanTitle(slide.title);
      setBanSubtitle(slide.subtitle);
      setBanCtaLabel(slide.ctaLabel);
      setBanTargetCategory(slide.targetCategory || 'all');
      setBanImageUrl(slide.imageUrl);
      if (
        slide.imageUrl.startsWith('http://') ||
        slide.imageUrl.startsWith('https://')
      ) {
        setBanUrlInput(slide.imageUrl);
      }
    } else {
      setBanEyebrow('Featured Collection');
      setBanTitle('');
      setBanSubtitle('');
      setBanCtaLabel('Shop Now');
      setBanTargetCategory(categories[0]?.slug || 'all');
      setBanImageUrl(PRESET_STUDIO_IMAGES[6].url);
    }
    setBannerModalOpen(true);
  };

  const handleBannerFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBanError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    setBanUploadingImage(true);
    setBanError(null);
    try {
      const asset = await api.uploadMedia(
        token,
        file,
        banTitle.trim() || file.name.replace(/\.[^.]+$/, '')
      );
      setBanImageUrl(asset.file_url);
      setBanUrlInput(asset.file_url);
      showNotice('success', `Uploaded "${asset.file_name}" to Media Library.`);
    } catch (err) {
      setBanError(
        err instanceof Error ? err.message : 'Unable to upload banner image.'
      );
    } finally {
      setBanUploadingImage(false);
    }
  };

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    setBanError(null);
    const title = banTitle.trim();
    const ctaLabel = banCtaLabel.trim() || 'Shop Now';
    const imageUrl = banImageUrl.trim();
    if (title.length < 2) {
      setBanError('Banner headline must be at least 2 characters.');
      return;
    }
    if (!imageUrl) {
      setBanError('Please choose or upload a banner image.');
      return;
    }
    setBanSaving(true);
    try {
      if (editingBanner) {
        await api.updateBanner(token, editingBanner.id, {
          eyebrow: banEyebrow.trim(),
          title,
          subtitle: banSubtitle.trim(),
          ctaLabel,
          targetCategory: banTargetCategory,
          imageUrl,
        });
        showNotice('success', `Updated banner "${title}".`);
      } else {
        await api.createBanner(token, {
          eyebrow: banEyebrow.trim(),
          title,
          subtitle: banSubtitle.trim(),
          ctaLabel,
          targetCategory: banTargetCategory,
          imageUrl,
        });
        showNotice('success', `Added website banner "${title}".`);
      }
      setBannerModalOpen(false);
      await onRefreshStorefront();
    } catch (err) {
      setBanError(err instanceof Error ? err.message : 'Unable to save banner.');
    } finally {
      setBanSaving(false);
    }
  };

  const handleDeleteBanner = async (slide: HeroSlide) => {
    try {
      await api.deleteBanner(token, slide.id);
      setConfirmDeleteBannerId(null);
      await onRefreshStorefront();
      showNotice('success', `Removed banner "${slide.title}".`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to delete banner.'
      );
    }
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const slides = storeConfig.heroSlides;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    const nextOrder = [...slides];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    try {
      await api.reorderBanners(
        token,
        nextOrder.map((s) => s.id)
      );
      await onRefreshStorefront();
      showNotice('success', 'Updated website banner display order.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to reorder banners.'
      );
    }
  };

  const handleSaveSaleHeading = async (e: FormEvent) => {
    e.preventDefault();
    if (!saleTitle.trim()) {
      showNotice('error', 'Sale section title cannot be empty.');
      return;
    }
    setSavingSaleHeading(true);
    try {
      await api.updateStoreConfig(token, {
        saleSectionTitle: saleTitle.trim(),
        saleSectionSubtitle: saleSubtitle.trim(),
      });
      await onRefreshStorefront();
      showNotice('success', 'Updated Sale section title and subtitle.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to update Sale heading.'
      );
    } finally {
      setSavingSaleHeading(false);
    }
  };

  const handleSaveLatestHeading = async (e: FormEvent) => {
    e.preventDefault();
    if (!latestTitle.trim()) {
      showNotice('error', 'Latest Collection title cannot be empty.');
      return;
    }
    setSavingLatestHeading(true);
    try {
      await api.updateStoreConfig(token, {
        latestSectionTitle: latestTitle.trim(),
        latestSectionSubtitle: latestSubtitle.trim(),
      });
      await onRefreshStorefront();
      showNotice('success', 'Updated Latest Collection title and subtitle.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'Unable to update Latest Collection heading.'
      );
    } finally {
      setSavingLatestHeading(false);
    }
  };

  const handleAddProductToSale = async (e: FormEvent) => {
    e.preventDefault();
    if (!saleSelectedProductId) {
      showNotice('error', 'Select a product to add to the Sale section.');
      return;
    }
    const target = products.find((p) => p.id === saleSelectedProductId);
    if (!target) return;

    const payload: Partial<Product> = { flashDeal: true };
    if (saleCustomPrice.trim()) {
      const parsedPrice = Number(saleCustomPrice);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        showNotice('error', 'Sale price must be a positive number.');
        return;
      }
      payload.price = parsedPrice;
    }
    if (saleCustomCompareAt.trim()) {
      const parsedCap = Number(saleCustomCompareAt);
      if (!Number.isFinite(parsedCap) || parsedCap <= 0) {
        showNotice('error', 'Compare-at price must be a positive number.');
        return;
      }
      payload.compareAtPrice = parsedCap;
    }

    setUpdatingSectionProduct(true);
    try {
      await api.updateProduct(token, target.id, payload);
      setSaleSelectedProductId('');
      setSaleCustomPrice('');
      setSaleCustomCompareAt('');
      await Promise.all([loadAdminData(), onRefreshStorefront()]);
      showNotice('success', `Added "${target.title}" to ${saleTitle}.`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to add product to sale.'
      );
    } finally {
      setUpdatingSectionProduct(false);
    }
  };

  const handleRemoveProductFromSale = async (product: Product) => {
    setUpdatingSectionProduct(true);
    try {
      await api.updateProduct(token, product.id, { flashDeal: false });
      await Promise.all([loadAdminData(), onRefreshStorefront()]);
      showNotice('success', `Removed "${product.title}" from ${saleTitle}.`);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to remove product from sale.'
      );
    } finally {
      setUpdatingSectionProduct(false);
    }
  };

  const currentLatestIds = Array.isArray(storeConfig.latestProductIds)
    ? storeConfig.latestProductIds
    : [];

  const handleAddProductToLatest = async (e: FormEvent) => {
    e.preventDefault();
    if (!latestSelectedProductId) {
      showNotice('error', 'Select a product to add to Latest Collection.');
      return;
    }
    if (currentLatestIds.includes(latestSelectedProductId)) {
      showNotice('error', 'Product is already in Latest Collection.');
      return;
    }
    const target = products.find((p) => p.id === latestSelectedProductId);
    setUpdatingSectionProduct(true);
    try {
      const nextIds = [latestSelectedProductId, ...currentLatestIds].slice(0, 24);
      await api.updateStoreConfig(token, { latestProductIds: nextIds });
      setLatestSelectedProductId('');
      await onRefreshStorefront();
      showNotice(
        'success',
        `Added "${target?.title || 'product'}" to ${latestTitle}.`
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'Unable to add product to Latest Collection.'
      );
    } finally {
      setUpdatingSectionProduct(false);
    }
  };

  const handleRemoveProductFromLatest = async (productId: string) => {
    const target = products.find((p) => p.id === productId);
    setUpdatingSectionProduct(true);
    try {
      const nextIds = currentLatestIds.filter((id) => id !== productId);
      await api.updateStoreConfig(token, { latestProductIds: nextIds });
      await onRefreshStorefront();
      showNotice(
        'success',
        `Removed "${target?.title || 'product'}" from ${latestTitle}.`
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'Unable to remove product from Latest Collection.'
      );
    } finally {
      setUpdatingSectionProduct(false);
    }
  };

  const handleMoveLatestProduct = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= currentLatestIds.length) return;
    const nextIds = [...currentLatestIds];
    const [moved] = nextIds.splice(index, 1);
    nextIds.splice(targetIndex, 0, moved);
    setUpdatingSectionProduct(true);
    try {
      await api.updateStoreConfig(token, { latestProductIds: nextIds });
      await onRefreshStorefront();
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'Unable to reorder Latest Collection.'
      );
    } finally {
      setUpdatingSectionProduct(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.resetSeedData(token);
      setConfirmReset(false);
      await Promise.all([loadAdminData(), onRefreshStorefront()]);
      showNotice('success', 'Storefront and catalog restored to default seed data.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to reset seed data.'
      );
    }
  };

  const apiBaseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/api` : '/api';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Collapsible Left Sidebar (Flat Navigation) */}
      <aside
        className={`bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div>
          <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            {!sidebarCollapsed && (
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                {storeConfig.logoText}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={
                sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
              }
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav aria-label="Admin sections" className="p-3 space-y-1">
            {operationalItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  style={
                    active
                      ? { backgroundColor: storeConfig.accentColor }
                      : undefined
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>
              );
            })}

            <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Website Content &amp; Branding
                </div>
              )}
              <div className="space-y-1">
                {cmsItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      style={
                        active
                          ? { backgroundColor: storeConfig.accentColor }
                          : undefined
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <button
            type="button"
            onClick={onToggleTheme}
            title={
              sidebarCollapsed
                ? theme === 'dark'
                  ? 'Light Mode'
                  : 'Dark Mode'
                : undefined
            }
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 shrink-0 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            )}
          </button>
          <button
            type="button"
            onClick={onNavigateStore}
            title={sidebarCollapsed ? 'View Storefront' : undefined}
            className="w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>View Storefront</span>}
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            title={sidebarCollapsed ? 'Sign Out' : undefined}
            className="w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400 dark:text-slate-500 font-medium">Admin</span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {allNavItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {notice && (
              <div
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  notice.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}
              >
                {notice.text}
              </div>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNavigateStore}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Open Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && dashboard && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total Products
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {dashboard.totalProducts}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Across {categories.length} categories
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Active Orders
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {dashboard.activeOrders}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Pending, confirmed, or in transit
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Revenue
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {formatCurrency(
                      dashboard.totalRevenue,
                      storeConfig.currencySymbol,
                      storeConfig.currencyCode
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Excludes cancelled orders
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Low Stock Items
                  </div>
                  <div
                    className={`text-2xl font-bold mt-1 tabular-nums ${
                      dashboard.lowStockCount > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {dashboard.lowStockCount}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    5 or fewer units left
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Orders */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Recent Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--store-accent-text)' }}
                    >
                      Manage all orders
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <th className="py-3 px-4">Order</th>
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Channel</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {dashboard.recentOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                            <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                              {ord.customer.fullName}
                            </td>
                            <td className="py-3 px-4 text-slate-500 dark:text-slate-400 capitalize">
                              {ord.source}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${statusStyle(
                                  ord.status
                                )}`}
                              >
                                {ord.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                              {formatCurrency(
                                ord.total,
                                storeConfig.currencySymbol,
                                storeConfig.currencyCode
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Low Stock Restock Queue
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('products')}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--store-accent-text)' }}
                    >
                      Inventory
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {dashboard.lowStockProducts.length === 0 ? (
                      <div className="p-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                        All catalog items have healthy stock levels.
                      </div>
                    ) : (
                      dashboard.lowStockProducts.map((p) => (
                        <div
                          key={p.id}
                          className="p-4 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {p.title}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {p.sku}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                            {p.stock} left
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Top Buying Customers */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Top Buying Customers
                    </h2>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ranked by total spend (excludes cancelled orders)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSearch('');
                        setOrderStatusFilter('All');
                        setActiveTab('orders');
                      }}
                      className="text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
                      style={{ color: 'var(--store-accent-text)' }}
                    >
                      View all orders
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/70">
                        <th className="py-3 px-4 w-14">Rank</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Location &amp; Contact</th>
                        <th className="py-3 px-4 text-right">Orders</th>
                        <th className="py-3 px-4 text-right">Items Bought</th>
                        <th className="py-3 px-4 text-right">Total Spent</th>
                        <th className="py-3 px-4 text-right">Last Order</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {!dashboard.topCustomers || dashboard.topCustomers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-8 text-center text-slate-500 dark:text-slate-400"
                          >
                            No active customer purchases recorded yet.
                          </td>
                        </tr>
                      ) : (
                        dashboard.topCustomers.map((customer, index) => {
                          const initials = customer.fullName
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0]?.toUpperCase() || '')
                            .join('') || 'C';
                          return (
                            <tr
                              key={customer.customerKey}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                            >
                              <td className="py-3 px-4 font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                #{index + 1}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                                    {customer.avatarUrl ? (
                                      <SafeImage
                                        src={customer.avatarUrl}
                                        alt={customer.fullName}
                                      />
                                    ) : (
                                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                        {initials}
                                      </span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                                      {customer.fullName}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                                      {customer.email || 'No email provided'}
                                      {customer.isRegistered ? ' · Registered' : ''}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                <div>{customer.city || '—'}</div>
                                {customer.phone && (
                                  <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                                    {customer.phone}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                                {customer.orderCount}
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                                {customer.itemsPurchased}
                              </td>
                              <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                                {formatCurrency(
                                  customer.totalSpent,
                                  storeConfig.currencySymbol,
                                  storeConfig.currencyCode
                                )}
                              </td>
                              <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                {new Date(customer.lastOrderAt).toLocaleDateString(
                                  'en-IN',
                                  {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  }
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderStatusFilter('All');
                                    setOrderSearch(
                                      customer.email || customer.fullName
                                    );
                                    setActiveTab('orders');
                                  }}
                                  className="text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
                                  style={{ color: 'var(--store-accent-text)' }}
                                >
                                  Orders
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Selling Products */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Top Selling Products
                    </h2>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ranked by units sold (excludes cancelled orders)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setProductSearch('');
                        setProductCatFilter('all');
                        setActiveTab('products');
                      }}
                      className="text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
                      style={{ color: 'var(--store-accent-text)' }}
                    >
                      Manage catalog
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/70">
                        <th className="py-3 px-4 w-14">Rank</th>
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Seller</th>
                        <th className="py-3 px-4 text-right">Units Sold</th>
                        <th className="py-3 px-4 text-right">Orders</th>
                        <th className="py-3 px-4 text-right">Revenue</th>
                        <th className="py-3 px-4 text-right">Stock</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {!dashboard.topSellingProducts ||
                      dashboard.topSellingProducts.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-8 text-center text-slate-500 dark:text-slate-400"
                          >
                            No product sales recorded yet.
                          </td>
                        </tr>
                      ) : (
                        dashboard.topSellingProducts.map((item, index) => (
                          <tr
                            key={item.productId || item.sku || item.title}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                          >
                            <td className="py-3 px-4 font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                              #{index + 1}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                                  <SafeImage
                                    src={item.imageUrl}
                                    alt={item.title}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                                    {item.title}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                                    <span className="font-mono">{item.sku}</span>
                                    {item.categoryName ? ` · ${item.categoryName}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                              {item.sellerName}
                            </td>
                            <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                              {item.unitsSold}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {item.orderCount}
                            </td>
                            <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                              {formatCurrency(
                                item.totalRevenue,
                                storeConfig.currencySymbol,
                                storeConfig.currencyCode
                              )}
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-semibold tabular-nums ${
                                item.currentStock === null
                                  ? 'text-slate-400 dark:text-slate-500'
                                  : item.currentStock <= 5
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {item.currentStock === null ? 'Removed' : item.currentStock}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {item.currentStock !== null ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProductCatFilter('all');
                                    setProductSearch(item.sku || item.title);
                                    setActiveTab('products');
                                  }}
                                  className="text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
                                  style={{ color: 'var(--store-accent-text)' }}
                                >
                                  View
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400 dark:text-slate-500">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 1b. USER MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              {/* User KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Registered Users
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {users.length}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Active Accounts
                  </div>
                  <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                    {users.filter((u) => u.status === 'active').length}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Suspended Accounts
                  </div>
                  <div
                    className={`text-2xl font-bold mt-1 tabular-nums ${
                      users.some((u) => u.status === 'suspended')
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {users.filter((u) => u.status === 'suspended').length}
                  </div>
                </div>
              </div>

              {/* Filter & Add User Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, phone, city..."
                      className="h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-64 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'active', 'suspended'] as const).map((status) => {
                      const active = userStatusFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setUserStatusFilter(status)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openUserModal(null)}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add User</span>
                </button>
              </div>

              {/* Users Table */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Contact &amp; Location</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Orders</th>
                        <th className="py-3 px-4 text-right">Total Spent</th>
                        <th className="py-3 px-4 text-right">Wallet</th>
                        <th className="py-3 px-4 text-right">Joined</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-10 text-center text-slate-500 dark:text-slate-400"
                          >
                            {users.length === 0
                              ? 'No registered customer accounts yet.'
                              : 'No users match your search or status filter.'}
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((usr) => {
                          const initials =
                            usr.fullName
                              .split(/\s+/)
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase() || '')
                              .join('') || 'U';
                          return (
                            <tr
                              key={usr.id}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                                    {usr.avatarUrl ? (
                                      <SafeImage
                                        src={usr.avatarUrl}
                                        alt={usr.fullName}
                                      />
                                    ) : (
                                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                        {initials}
                                      </span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                                      {usr.fullName}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                                      {usr.email}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                <div>{usr.city || '—'}</div>
                                <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                                  {usr.phone || 'No phone'}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold capitalize ${
                                    usr.status === 'suspended'
                                      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                      : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                  }`}
                                >
                                  {usr.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums">
                                {usr.orderCount > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOrderStatusFilter('All');
                                      setOrderSearch(usr.email);
                                      setActiveTab('orders');
                                    }}
                                    className="font-semibold hover:underline"
                                    style={{ color: 'var(--store-accent-text)' }}
                                  >
                                    {usr.orderCount}
                                  </button>
                                ) : (
                                  <span className="text-slate-400 dark:text-slate-500">0</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                                {formatCurrency(
                                  usr.totalSpent,
                                  storeConfig.currencySymbol,
                                  storeConfig.currencyCode
                                )}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                                {formatCurrency(
                                  usr.walletBalance,
                                  storeConfig.currencySymbol,
                                  storeConfig.currencyCode
                                )}
                              </td>
                              <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                {new Date(usr.createdAt).toLocaleDateString(
                                  'en-IN',
                                  {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  }
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {confirmDeleteUserId === usr.id ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUserId(null)}
                                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteUser(usr)}
                                      className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700"
                                    >
                                      Confirm
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      title="Manage user"
                                      aria-label={`Manage ${usr.fullName}`}
                                      onClick={() => openUserModal(usr)}
                                      className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title={
                                        usr.status === 'active'
                                          ? 'Suspend user'
                                          : 'Activate user'
                                      }
                                      aria-label={
                                        usr.status === 'active'
                                          ? `Suspend ${usr.fullName}`
                                          : `Activate ${usr.fullName}`
                                      }
                                      onClick={() => handleToggleUserStatus(usr)}
                                      className={`p-1.5 rounded-md ${
                                        usr.status === 'active'
                                          ? 'text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                          : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                      }`}
                                    >
                                      {usr.status === 'active' ? (
                                        <Ban className="w-3.5 h-3.5" />
                                      ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      title="Delete user"
                                      aria-label={`Delete ${usr.fullName}`}
                                      onClick={() => setConfirmDeleteUserId(usr.id)}
                                      className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 1c. WEBSITE BANNER */}
          {activeTab === 'banners' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Homepage Hero Banners
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Add, edit, reorder, or remove the rotating hero banners shown at the top of the storefront ({storeConfig.heroSlides.length} active).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openBannerModal(null)}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Banner</span>
                </button>
              </div>

              {storeConfig.heroSlides.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    No website banners configured
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add a hero banner to showcase featured collections on your storefront homepage.
                  </p>
                  <button
                    type="button"
                    onClick={() => openBannerModal(null)}
                    className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    style={{ backgroundColor: storeConfig.accentColor }}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create First Banner</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {storeConfig.heroSlides.map((slide, idx) => {
                    const targetCat = categories.find(
                      (c) => c.slug === slide.targetCategory
                    );
                    return (
                      <div
                        key={slide.id}
                        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                      >
                        <div className="lg:col-span-5 relative min-h-[190px] bg-slate-900">
                          <SafeImage
                            src={slide.imageUrl}
                            alt={slide.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-transparent p-5 flex flex-col justify-end">
                            {slide.eyebrow && (
                              <span className="text-[11px] font-semibold text-slate-200">
                                {slide.eyebrow}
                              </span>
                            )}
                            <div className="text-base font-bold text-white leading-snug line-clamp-2 mt-0.5">
                              {slide.title}
                            </div>
                          </div>
                          <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[11px] font-mono font-semibold">
                            Slide #{idx + 1}
                          </span>
                        </div>

                        <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {slide.eyebrow || 'No eyebrow label'}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Links to:{' '}
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {targetCat
                                    ? targetCat.name
                                    : slide.targetCategory === 'all'
                                      ? 'All Products'
                                      : slide.targetCategory}
                                </span>
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">
                              {slide.title}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {slide.subtitle || 'No subtitle description set.'}
                            </p>
                            <div className="pt-1">
                              <span
                                className="inline-flex items-center px-3 py-1 rounded-md text-xs font-semibold text-white"
                                style={{ backgroundColor: storeConfig.accentColor }}
                              >
                                {slide.ctaLabel}
                              </span>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveBanner(idx, -1)}
                                title="Move up"
                                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                                <span>Up</span>
                              </button>
                              <button
                                type="button"
                                disabled={idx === storeConfig.heroSlides.length - 1}
                                onClick={() => handleMoveBanner(idx, 1)}
                                title="Move down"
                                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                                <span>Down</span>
                              </button>
                            </div>

                            {confirmDeleteBannerId === slide.id ? (
                              <div className="inline-flex items-center gap-2">
                                <span className="text-xs text-slate-600 dark:text-slate-300">
                                  Remove banner?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBannerId(null)}
                                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBanner(slide)}
                                  className="h-8 px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                                >
                                  Confirm
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openBannerModal(slide)}
                                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit Banner</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBannerId(slide.id)}
                                  className="h-8 px-3 rounded-lg border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filter products, SKU, seller..."
                      className="h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-64 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
                    />
                  </div>
                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductModalOpen(true);
                  }}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">SKU</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Seller</th>
                        <th className="py-3 px-4 text-right">Price</th>
                        <th className="py-3 px-4 text-right">Stock</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-10 text-center text-slate-500 dark:text-slate-400"
                          >
                            No products match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                                  <SafeImage src={p.imageUrl} alt={p.title} />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[260px]">
                                    {p.title}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {p.flashDeal ? 'Flash Deal' : p.featured ? 'Featured' : 'Standard'}
                                    {Array.isArray(p.images) && p.images.length > 1
                                      ? ` · ${p.images.length} photos`
                                      : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                              {p.sku}
                            </td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                              {p.categoryName}
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                              {p.sellerName}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                              {formatCurrency(
                                p.price,
                                storeConfig.currencySymbol,
                                storeConfig.currencyCode
                              )}
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-semibold tabular-nums ${
                                p.stock <= 5
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {p.stock}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${p.title}`}
                                  onClick={() => {
                                    setEditingProduct(p);
                                    setProductModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${p.title}`}
                                  onClick={() => handleDeleteProduct(p)}
                                  className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    placeholder="Filter categories..."
                    className="h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-64 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openCategoryModal(null)}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category</span>
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Slug</th>
                        <th className="py-3 px-4">Description</th>
                        <th className="py-3 px-4 text-right">Order</th>
                        <th className="py-3 px-4 text-right">Products</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredCategories.map((cat) => {
                        const count = products.filter(
                          (p) => p.categoryId === cat.id
                        ).length;
                        return (
                          <tr key={cat.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                                  <SafeImage
                                    src={cat.imageUrl}
                                    alt={cat.name}
                                  />
                                </div>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {cat.name}
                                </span>
                                {cat.is_active === false && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-500">
                                    Hidden
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                              {cat.slug}
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                              {cat.description}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                              {cat.displayOrder}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900 dark:text-white">
                              {count}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${cat.name}`}
                                  onClick={() => openCategoryModal(cat)}
                                  className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${cat.name}`}
                                  onClick={() => handleDeleteCategory(cat)}
                                  className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3b. ADD SALE & LATEST COLLECTION */}
          {activeTab === 'sales' && (
            <div className="space-y-8">
              {/* Section 1: Sale UPTO 50% OFF */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/70">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Sale Section (Storefront Section 1)
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Edit heading text and manage products featured in the storefront sale grid.
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {products.filter((p) => p.flashDeal).length} product(s) active
                  </span>
                </div>

                <div className="p-6 space-y-6">
                  {/* Edit Sale Title & Subtitle */}
                  <form
                    onSubmit={handleSaveSaleHeading}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Edit Sale Title &amp; Subtitle
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Section Title *
                        </label>
                        <input
                          required
                          type="text"
                          maxLength={100}
                          value={saleTitle}
                          onChange={(e) => setSaleTitle(e.target.value)}
                          placeholder="Sale UPTO 50% OFF"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Section Subtitle
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={saleSubtitle}
                          onChange={(e) => setSaleSubtitle(e.target.value)}
                          placeholder="Limited-time markdowns up to 50% off..."
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingSaleHeading}
                        className="h-8 px-4 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
                        style={{ backgroundColor: storeConfig.accentColor }}
                      >
                        {savingSaleHeading ? 'Saving...' : 'Save Sale Heading'}
                      </button>
                    </div>
                  </form>

                  {/* Add Product to Sale */}
                  <form
                    onSubmit={handleAddProductToSale}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Add Product to &ldquo;{saleTitle || 'Sale'}&rdquo;
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Filter Catalog
                        </label>
                        <input
                          type="search"
                          value={saleProductFilter}
                          onChange={(e) => setSaleProductFilter(e.target.value)}
                          placeholder="Search name or SKU..."
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Select Product *
                        </label>
                        <select
                          value={saleSelectedProductId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setSaleSelectedProductId(nextId);
                            const picked = products.find((p) => p.id === nextId);
                            if (picked) {
                              setSaleCustomPrice(String(picked.price));
                              setSaleCustomCompareAt(
                                picked.compareAtPrice
                                  ? String(picked.compareAtPrice)
                                  : ''
                              );
                            } else {
                              setSaleCustomPrice('');
                              setSaleCustomCompareAt('');
                            }
                          }}
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        >
                          <option value="">Choose a product to add...</option>
                          {products
                            .filter((p) => {
                              if (p.flashDeal) return false;
                              const q = saleProductFilter.trim().toLowerCase();
                              return (
                                !q ||
                                p.title.toLowerCase().includes(q) ||
                                p.sku.toLowerCase().includes(q)
                              );
                            })
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.sku}) —{' '}
                                {formatCurrency(
                                  p.price,
                                  storeConfig.currencySymbol,
                                  storeConfig.currencyCode
                                )}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Sale Price ({storeConfig.currencySymbol})
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={saleCustomPrice}
                          onChange={(e) => setSaleCustomPrice(e.target.value)}
                          placeholder="Optional"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Original ({storeConfig.currencySymbol})
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={saleCustomCompareAt}
                          onChange={(e) => setSaleCustomCompareAt(e.target.value)}
                          placeholder="Compare at"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                      <div className="md:col-span-1 flex justify-end">
                        <button
                          type="submit"
                          disabled={
                            updatingSectionProduct || !saleSelectedProductId
                          }
                          className="w-full h-9 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center justify-center gap-1 disabled:opacity-50 whitespace-nowrap"
                          style={{ backgroundColor: storeConfig.accentColor }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Current Sale Products Table */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            <th className="py-2.5 px-4">Product</th>
                            <th className="py-2.5 px-4">Category</th>
                            <th className="py-2.5 px-4 text-right">Sale Price</th>
                            <th className="py-2.5 px-4 text-right">Original Price</th>
                            <th className="py-2.5 px-4 text-right">Discount</th>
                            <th className="py-2.5 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {products.filter((p) => p.flashDeal).length === 0 ? (
                            <tr>
                              <td
                                colSpan={6}
                                className="py-8 text-center text-slate-500 dark:text-slate-400"
                              >
                                No products currently in this Sale section. Add one above.
                              </td>
                            </tr>
                          ) : (
                            products
                              .filter((p) => p.flashDeal)
                              .map((p) => {
                                const discountPct =
                                  p.compareAtPrice && p.compareAtPrice > p.price
                                    ? Math.round(
                                        ((p.compareAtPrice - p.price) /
                                          p.compareAtPrice) *
                                          100
                                      )
                                    : null;
                                return (
                                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                                    <td className="py-2.5 px-4">
                                      <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                                          <SafeImage src={p.imageUrl} alt={p.title} />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                                            {p.title}
                                          </div>
                                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                            {p.sku}
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                                      {p.categoryName}
                                    </td>
                                    <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                                      {formatCurrency(
                                        p.price,
                                        storeConfig.currencySymbol,
                                        storeConfig.currencyCode
                                      )}
                                    </td>
                                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-500 dark:text-slate-400">
                                      {p.compareAtPrice
                                        ? formatCurrency(
                                            p.compareAtPrice,
                                            storeConfig.currencySymbol,
                                            storeConfig.currencyCode
                                          )
                                        : '—'}
                                    </td>
                                    <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                      {discountPct ? `${discountPct}% OFF` : '—'}
                                    </td>
                                    <td className="py-2.5 px-4 text-right">
                                      <button
                                        type="button"
                                        disabled={updatingSectionProduct}
                                        onClick={() => handleRemoveProductFromSale(p)}
                                        className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-50"
                                      >
                                        Remove
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Latest Collection */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/70">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Latest Collection Section (Storefront Section 2)
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Edit heading text and choose which products appear in Latest Collection.
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {
                      currentLatestIds.filter((id) =>
                        products.some((p) => p.id === id)
                      ).length
                    }{' '}
                    product(s) selected
                  </span>
                </div>

                <div className="p-6 space-y-6">
                  {/* Edit Latest Collection Title & Subtitle */}
                  <form
                    onSubmit={handleSaveLatestHeading}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Edit Latest Collection Title &amp; Subtitle
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Section Title *
                        </label>
                        <input
                          required
                          type="text"
                          maxLength={100}
                          value={latestTitle}
                          onChange={(e) => setLatestTitle(e.target.value)}
                          placeholder="Latest Collection"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Section Subtitle
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={latestSubtitle}
                          onChange={(e) => setLatestSubtitle(e.target.value)}
                          placeholder="Newest arrivals across electronics, home kitchen..."
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingLatestHeading}
                        className="h-8 px-4 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
                        style={{ backgroundColor: storeConfig.accentColor }}
                      >
                        {savingLatestHeading
                          ? 'Saving...'
                          : 'Save Latest Collection Heading'}
                      </button>
                    </div>
                  </form>

                  {/* Add Product to Latest Collection */}
                  <form
                    onSubmit={handleAddProductToLatest}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Add Product to &ldquo;{latestTitle || 'Latest Collection'}&rdquo;
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-4">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Filter Catalog
                        </label>
                        <input
                          type="search"
                          value={latestProductFilter}
                          onChange={(e) => setLatestProductFilter(e.target.value)}
                          placeholder="Search name or SKU..."
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                      </div>
                      <div className="md:col-span-6">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Select Product *
                        </label>
                        <select
                          value={latestSelectedProductId}
                          onChange={(e) => setLatestSelectedProductId(e.target.value)}
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        >
                          <option value="">Choose a product to add...</option>
                          {products
                            .filter((p) => {
                              if (currentLatestIds.includes(p.id)) return false;
                              const q = latestProductFilter.trim().toLowerCase();
                              return (
                                !q ||
                                p.title.toLowerCase().includes(q) ||
                                p.sku.toLowerCase().includes(q)
                              );
                            })
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.sku}) —{' '}
                                {formatCurrency(
                                  p.price,
                                  storeConfig.currencySymbol,
                                  storeConfig.currencyCode
                                )}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          disabled={
                            updatingSectionProduct || !latestSelectedProductId
                          }
                          className="w-full h-9 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center justify-center gap-1 disabled:opacity-50 whitespace-nowrap"
                          style={{ backgroundColor: storeConfig.accentColor }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Product</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Current Latest Collection Products Table */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            <th className="py-2.5 px-4 w-16">Order</th>
                            <th className="py-2.5 px-4">Product</th>
                            <th className="py-2.5 px-4">Category</th>
                            <th className="py-2.5 px-4 text-right">Price</th>
                            <th className="py-2.5 px-4 text-right">Reorder</th>
                            <th className="py-2.5 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                          {currentLatestIds.filter((id) =>
                            products.some((p) => p.id === id)
                          ).length === 0 ? (
                            <tr>
                              <td
                                colSpan={6}
                                className="py-8 text-center text-slate-500 dark:text-slate-400"
                              >
                                No products in Latest Collection yet. Add products above.
                              </td>
                            </tr>
                          ) : (
                            currentLatestIds.map((prodId, idx) => {
                              const p = products.find((item) => item.id === prodId);
                              if (!p) return null;
                              return (
                                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                                  <td className="py-2.5 px-4 font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                    #{idx + 1}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                                        <SafeImage src={p.imageUrl} alt={p.title} />
                                      </div>
                                      <div className="min-w-0">
                                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                                          {p.title}
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                          {p.sku}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                                    {p.categoryName}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                                    {formatCurrency(
                                      p.price,
                                      storeConfig.currencySymbol,
                                      storeConfig.currencyCode
                                    )}
                                  </td>
                                  <td className="py-2.5 px-4 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={idx === 0 || updatingSectionProduct}
                                        onClick={() =>
                                          handleMoveLatestProduct(idx, -1)
                                        }
                                        aria-label={`Move ${p.title} up`}
                                        className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          idx === currentLatestIds.length - 1 ||
                                          updatingSectionProduct
                                        }
                                        onClick={() =>
                                          handleMoveLatestProduct(idx, 1)
                                        }
                                        aria-label={`Move ${p.title} down`}
                                        className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                                      >
                                        <ArrowDown className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-4 text-right">
                                    <button
                                      type="button"
                                      disabled={updatingSectionProduct}
                                      onClick={() =>
                                        handleRemoveProductFromLatest(p.id)
                                      }
                                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-50"
                                    >
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {(['All', ...ORDER_STATUS_OPTIONS] as const).map((status) => {
                    const active = orderStatusFilter === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderStatusFilter(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order #, customer, phone..."
                    className="h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-64 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
                  />
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        <th className="py-3 px-4">Order #</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Items</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-10 text-center text-slate-500 dark:text-slate-400"
                          >
                            No orders match this status filter.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                            <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900 dark:text-white">
                                {ord.customer.fullName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {ord.customer.city} · {ord.customer.phone}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-300 capitalize">
                              {ord.source}
                            </td>
                            <td className="py-3 px-4 tabular-nums text-slate-700 dark:text-slate-300">
                              {ord.items.reduce((s, i) => s + i.quantity, 0)}{' '}
                              item(s)
                            </td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                              {formatCurrency(
                                ord.total,
                                storeConfig.currencySymbol,
                                storeConfig.currencyCode
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                aria-label={`Status for ${ord.orderNumber}`}
                                value={ord.status}
                                onChange={(e) =>
                                  handleOrderStatusChange(
                                    ord.id,
                                    e.target.value as OrderStatus
                                  )
                                }
                                className={`h-8 px-2.5 rounded-md border text-[11px] font-semibold focus:outline-none ${statusStyle(
                                  ord.status
                                )}`}
                              >
                                {ORDER_STATUS_OPTIONS.map((s) => (
                                  <option key={s} value={s} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(ord)}
                                className="text-xs font-semibold hover:underline"
                                style={{ color: 'var(--store-accent-text)' }}
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CONTACT US EDITOR */}
          {activeTab === 'contact' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveContactUs}
                className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6"
              >
                <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Contact Us Page Details
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Edit all headings, contact channels, office address, and
                    support hours shown on your storefront Contact Us page.
                  </p>
                </div>

                {/* Section Header */}
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Section Header
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Section Title
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={100}
                        value={contactSectionTitle}
                        onChange={(e) => setContactSectionTitle(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Bottom Track Prompt
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={contactTrackPrompt}
                        onChange={(e) => setContactTrackPrompt(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Section Subtitle
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={contactSectionSubtitle}
                      onChange={(e) => setContactSectionSubtitle(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* Email Support */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Email Support
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Email Heading
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={80}
                        value={contactEmailLabel}
                        onChange={(e) => setContactEmailLabel(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Support Email Address
                      </label>
                      <input
                        required
                        type="email"
                        maxLength={120}
                        value={cfgEmail}
                        onChange={(e) => setCfgEmail(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Email Description Note
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={contactEmailNote}
                      onChange={(e) => setContactEmailNote(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* Phone Line */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Phone Line
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Phone Heading
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={80}
                        value={contactPhoneLabel}
                        onChange={(e) => setContactPhoneLabel(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Phone Number
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={40}
                        value={cfgPhone}
                        onChange={(e) => setCfgPhone(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Phone Description Note
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={contactPhoneNote}
                      onChange={(e) => setContactPhoneNote(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* Headquarters & Returns */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Headquarters & Returns
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Address Heading
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={80}
                        value={contactAddressLabel}
                        onChange={(e) => setContactAddressLabel(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Office / Returns Address
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={160}
                        value={cfgAddress}
                        onChange={(e) => setCfgAddress(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Support Hours */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Support Hours
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Hours Heading
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={80}
                        value={contactHoursLabel}
                        onChange={(e) => setContactHoursLabel(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Hours Schedule
                      </label>
                      <input
                        required
                        type="text"
                        maxLength={120}
                        value={contactHoursValue}
                        onChange={(e) => setContactHoursValue(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Hours Note
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={contactHoursNote}
                      onChange={(e) => setContactHoursNote(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingContact}
                    className="h-10 px-5 rounded-lg text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                    style={{ backgroundColor: storeConfig.accentColor }}
                  >
                    {savingContact
                      ? 'Saving Contact Us Details...'
                      : 'Save Contact Us Details'}
                  </button>
                </div>
              </form>

              {/* Live Storefront Preview */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Live Storefront Preview
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    /contact
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {contactSectionTitle || 'Customer Support'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {contactSectionSubtitle}
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  <div className="py-4 first:pt-0 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {contactEmailLabel || 'Email Support'}
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 break-all">
                        {cfgEmail}
                      </div>
                      {contactEmailNote && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {contactEmailNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="py-4 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {contactPhoneLabel || 'Phone Line'}
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {cfgPhone}
                      </div>
                      {contactPhoneNote && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {contactPhoneNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="py-4 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {contactAddressLabel || 'Headquarters & Returns'}
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {cfgAddress}
                      </div>
                    </div>
                  </div>

                  <div className="py-4 last:pb-0 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {contactHoursLabel || 'Support Hours'}
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {contactHoursValue}
                      </div>
                      {contactHoursNote && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {contactHoursNote}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-600 dark:text-slate-400">
                    {contactTrackPrompt || 'Checking a shipment status?'}
                  </span>
                  <span
                    className="font-semibold whitespace-nowrap shrink-0"
                    style={{ color: 'var(--store-accent-text)' }}
                  >
                    Track Order
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 5. GENERAL & BRANDING (CMS SITE SETTINGS & API) */}
          {activeTab === 'cms-general' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left: White-Label Store Configuration */}
              <form
                onSubmit={handleSaveSettings}
                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5"
              >
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    General &amp; Branding (`site_settings`)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Configure store identity, logo, favicon, theme colors, contact details, currency, and browser SEO meta tags.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Store Name
                    </label>
                    <input
                      required
                      type="text"
                      value={cfgStoreName}
                      onChange={(e) => setCfgStoreName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Header Wordmark
                    </label>
                    <input
                      required
                      type="text"
                      value={cfgLogoText}
                      onChange={(e) => setCfgLogoText(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Store Tagline
                  </label>
                  <input
                    type="text"
                    value={cfgTagline}
                    onChange={(e) => setCfgTagline(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>

                {/* Logo & Favicon Pickers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Header Logo Image
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          ref={logoFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleBrandingFileUpload('logo', e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingBrandingTarget === 'logo'}
                          onClick={() => logoFileInputRef.current?.click()}
                          className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          {uploadingBrandingTarget === 'logo' ? '...' : 'Upload'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerTarget('logo')}
                          className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Library
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={cfgLogoUrl}
                      onChange={(e) => setCfgLogoUrl(e.target.value)}
                      placeholder="Optional logo URL (/uploads/...)"
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                    {cfgLogoUrl && (
                      <div className="flex items-center justify-between gap-2">
                        <img
                          src={cfgLogoUrl}
                          alt="Logo preview"
                          className="h-8 max-w-[140px] object-contain rounded bg-white p-1 border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => setCfgLogoUrl('')}
                          className="text-[11px] text-rose-600 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Browser Favicon
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          ref={faviconFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleBrandingFileUpload('favicon', e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingBrandingTarget === 'favicon'}
                          onClick={() => faviconFileInputRef.current?.click()}
                          className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          {uploadingBrandingTarget === 'favicon' ? '...' : 'Upload'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerTarget('favicon')}
                          className="h-7 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Library
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={cfgFaviconUrl}
                      onChange={(e) => setCfgFaviconUrl(e.target.value)}
                      placeholder="Optional favicon URL (/uploads/...)"
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                    {cfgFaviconUrl && (
                      <div className="flex items-center justify-between gap-2">
                        <img
                          src={cfgFaviconUrl}
                          alt="Favicon preview"
                          className="h-7 w-7 object-contain rounded bg-white p-0.5 border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => setCfgFaviconUrl('')}
                          className="text-[11px] text-rose-600 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Primary Accent Color
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {ACCENT_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setCfgAccent(preset.hex)}
                          className={`h-8 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                            cfgAccent.toUpperCase() === preset.hex
                              ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      ))}
                      <input
                        type="color"
                        aria-label="Custom accent color"
                        value={cfgAccent}
                        onChange={(e) => setCfgAccent(e.target.value)}
                        className="w-9 h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Secondary Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Secondary color"
                        value={cfgSecondaryColor}
                        onChange={(e) => setCfgSecondaryColor(e.target.value)}
                        className="w-9 h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={cfgSecondaryColor}
                        onChange={(e) => setCfgSecondaryColor(e.target.value)}
                        className="w-full h-8 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Currency Symbol
                    </label>
                    <input
                      required
                      type="text"
                      maxLength={4}
                      value={cfgCurrencySymbol}
                      onChange={(e) => setCfgCurrencySymbol(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Currency Code
                    </label>
                    <input
                      required
                      type="text"
                      maxLength={6}
                      value={cfgCurrencyCode}
                      onChange={(e) => setCfgCurrencyCode(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm font-mono uppercase focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Free Ship Over
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={cfgThreshold}
                      onChange={(e) => setCfgThreshold(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Top Announcement Bar
                  </label>
                  <input
                    type="text"
                    value={cfgAnnouncement}
                    onChange={(e) => setCfgAnnouncement(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Support Email
                    </label>
                    <input
                      type="email"
                      value={cfgEmail}
                      onChange={(e) => setCfgEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Support Phone
                    </label>
                    <input
                      type="text"
                      value={cfgPhone}
                      onChange={(e) => setCfgPhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={cfgWhatsapp}
                      onChange={(e) => setCfgWhatsapp(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Support Address
                  </label>
                  <input
                    type="text"
                    value={cfgAddress}
                    onChange={(e) => setCfgAddress(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>

                {/* SEO Meta Tags */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Browser Title &amp; SEO Meta Tags
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Browser Tab Title (`meta_title`)
                    </label>
                    <input
                      type="text"
                      value={cfgMetaTitle}
                      onChange={(e) => setCfgMetaTitle(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      SEO Description (`meta_description`)
                    </label>
                    <textarea
                      rows={2}
                      value={cfgMetaDescription}
                      onChange={(e) => setCfgMetaDescription(e.target.value)}
                      className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-95"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  Save General &amp; Branding Settings
                </button>
              </form>

              {/* Right: Android REST API Integration & Seed Reset */}
              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Android &amp; Shared REST API Configuration
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Connect a native Android app (Retrofit/Kotlin) or web storefront to this unified MySQL-backed API.
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      Base API URL
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
                        {apiBaseUrl}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(apiBaseUrl);
                          setCopiedBase(true);
                          window.setTimeout(() => setCopiedBase(false), 1500);
                        }}
                        className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0"
                      >
                        {copiedBase ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedBase ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Admin / Integration API Key (`X-API-Key`)
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {authStatus.hasApiKey
                            ? 'An API key is currently active (stored hashed).'
                            : 'No integration API key generated yet.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleGenerateApiKey}
                        className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Key className="w-3.5 h-3.5" />
                        <span>
                          {authStatus.hasApiKey ? 'Rotate Key' : 'Generate Key'}
                        </span>
                      </button>
                    </div>

                    {generatedApiKey && (
                      <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
                        <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                          Copy this key now into your Android `BuildConfig` or
                          server environment — it will not be displayed again:
                        </div>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 px-2.5 py-1.5 rounded bg-white dark:bg-slate-950 border border-amber-200 dark:border-amber-800 text-xs font-mono text-slate-900 dark:text-slate-100 truncate">
                            {generatedApiKey}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(generatedApiKey);
                              setCopiedKey(true);
                              window.setTimeout(() => setCopiedKey(false), 1500);
                            }}
                            className="h-8 px-2.5 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shrink-0"
                          >
                            {copiedKey ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      Available REST Endpoints
                    </div>
                    <div className="space-y-1.5 text-[11px] font-mono">
                      {[
                        ['GET', '/api/config', 'Public'],
                        ['GET', '/api/categories', 'Public'],
                        ['GET', '/api/products?q=&category=&sort=&page=', 'Public'],
                        ['GET', '/api/products/:slug', 'Public'],
                        ['POST', '/api/orders', 'Public'],
                        ['POST', '/api/admin/upload', 'Auth'],
                        ['GET', '/api/admin/media', 'Auth'],
                        ['PATCH', '/api/admin/site-settings', 'Auth'],
                        ['GET', '/api/admin/page-sections', 'Auth'],
                        ['GET', '/api/admin/navigation-links', 'Auth'],
                        ['POST', '/api/admin/products', 'Auth'],
                        ['PATCH', '/api/orders/:id/status', 'Auth'],
                      ].map(([method, path, scope]) => (
                        <div
                          key={`${method}-${path}`}
                          className="flex items-center justify-between py-1 px-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 gap-2"
                        >
                          <div className="truncate">
                            <span className="font-bold text-slate-900 dark:text-white mr-2">
                              {method}
                            </span>
                            <span className="text-slate-600 dark:text-slate-300">{path}</span>
                          </div>
                          <span className="text-[10px] font-sans font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                            {scope}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Reset Seed Data */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Reset Client Demo Data
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Restore default categories, products, sample orders, and
                      branding.
                    </p>
                  </div>
                  {confirmReset ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleResetDemo}
                        className="h-9 px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                      >
                        Confirm Reset
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Seed</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {(activeTab === 'cms-sections' ||
            activeTab === 'cms-menus' ||
            activeTab === 'cms-media') && (
            <AdminCmsTabs
              activeTab={activeTab}
              token={token}
              accentColor={storeConfig.accentColor}
              onRefreshStorefront={onRefreshStorefront}
              onNotice={showNotice}
            />
          )}
        </main>
      </div>

      {/* Add/Edit Product Modal */}
      <AdminProductModal
        open={productModalOpen}
        token={token}
        editingProduct={editingProduct}
        categories={effectiveCategories}
        accentColor={storeConfig.accentColor}
        currencySymbol={storeConfig.currencySymbol}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveProduct}
      />

      {/* Add/Edit Category Modal */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCatModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Category Name *
                </label>
                <input
                  required
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Category Image
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={categoryFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCategoryFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={catUploadingImage}
                      onClick={() => categoryFileInputRef.current?.click()}
                      className="h-7 px-2.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {catUploadingImage ? 'Uploading...' : 'Upload'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerTarget('category')}
                      className="h-7 px-2.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                    >
                      <FolderOpen className="w-3 h-3" />
                      <span>Library</span>
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={catImageUrl}
                  onChange={(e) => setCatImageUrl(e.target.value)}
                  placeholder="/uploads/... or https://..."
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
                <select
                  value={
                    PRESET_STUDIO_IMAGES.some((p) => p.url === catImageUrl)
                      ? catImageUrl
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) setCatImageUrl(e.target.value);
                  }}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="">Or choose studio preset...</option>
                  {PRESET_STUDIO_IMAGES.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={catOrder}
                    onChange={(e) => setCatOrder(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={catIsActive}
                    onChange={(e) => setCatIsActive(e.target.checked)}
                    className="w-4 h-4 accent-slate-900 dark:accent-slate-200"
                  />
                  <span>Active on Storefront</span>
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Order Receipt</div>
                <h2 className="text-base font-bold font-mono text-slate-900 dark:text-white">
                  {selectedOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-500 dark:text-slate-400">Customer</div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {selectedOrder.customer.fullName}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {selectedOrder.customer.phone}
                  </div>
                  {selectedOrder.customer.email && (
                    <div className="text-slate-600 dark:text-slate-300">
                      {selectedOrder.customer.email}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-500 dark:text-slate-400">Shipping</div>
                  <div className="text-slate-700 dark:text-slate-200">
                    {selectedOrder.customer.address}
                  </div>
                  <div className="text-slate-700 dark:text-slate-200">
                    {selectedOrder.customer.city},{' '}
                    {selectedOrder.customer.postalCode}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 capitalize">
                    Channel: {selectedOrder.source}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl px-4">
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.quantity} × {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {item.sku} · {item.sellerName}
                      </div>
                    </div>
                    <div className="font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(
                        item.unitPrice * item.quantity,
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 text-sm font-bold text-slate-900 dark:text-white">
                <span>Total ({selectedOrder.paymentMethod})</span>
                <span className="tabular-nums">
                  {formatCurrency(
                    selectedOrder.total,
                    storeConfig.currencySymbol,
                    storeConfig.currencyCode
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Manage User Modal */}
      {userModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setUserModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingUser ? 'Manage User' : 'Add New User'}
                </h2>
                {editingUser && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{editingUser.email}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              {usrError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                  {usrError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={usrFullName}
                    onChange={(e) => setUsrFullName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Account Status
                  </label>
                  <select
                    value={usrStatus}
                    onChange={(e) =>
                      setUsrStatus(
                        e.target.value === 'suspended' ? 'suspended' : 'active'
                      )
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  >
                    <option value="active" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Active</option>
                    <option value="suspended" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Suspended</option>
                  </select>
                </div>
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={usrEmail}
                    onChange={(e) => setUsrEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    {editingUser ? 'Reset Password (optional)' : 'Password * (min 8 chars)'}
                  </label>
                  <input
                    required={!editingUser}
                    minLength={editingUser ? undefined : 8}
                    type="password"
                    value={usrPassword}
                    onChange={(e) => setUsrPassword(e.target.value)}
                    placeholder={editingUser ? 'Leave blank to keep current' : ''}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={usrPhone}
                    onChange={(e) => setUsrPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  value={usrAddress}
                  onChange={(e) => setUsrAddress(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={usrCity}
                    onChange={(e) => setUsrCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    PIN / Postal Code
                  </label>
                  <input
                    type="text"
                    value={usrPostalCode}
                    onChange={(e) => setUsrPostalCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              </div>

              {editingUser ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Wallet Adjustment
                    </span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      Current:{' '}
                      {formatCurrency(
                        editingUser.walletBalance,
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={usrWalletOp}
                      onChange={(e) =>
                        setUsrWalletOp(
                          e.target.value === 'debit' ? 'debit' : 'credit'
                        )
                      }
                      className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-semibold"
                    >
                      <option value="credit" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Credit (+)</option>
                      <option value="debit" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Debit (-)</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={usrWalletAdj}
                      onChange={(e) => setUsrWalletAdj(e.target.value)}
                      placeholder={`Amount (${storeConfig.currencySymbol})`}
                      className="col-span-2 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                  <input
                    type="text"
                    value={usrWalletNote}
                    onChange={(e) => setUsrWalletNote(e.target.value)}
                    placeholder="Reason / note (optional)"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Initial Wallet Balance ({storeConfig.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={usrInitialWallet}
                    onChange={(e) => setUsrInitialWallet(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              )}

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={usrSaving}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  {usrSaving
                    ? 'Saving...'
                    : editingUser
                      ? 'Save Changes'
                      : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Website Banner Modal */}
      {bannerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBannerModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingBanner ? 'Edit Website Banner' : 'Add Website Banner'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Changes appear immediately on the storefront homepage slider.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBannerModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="p-6 space-y-4">
              {banError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                  {banError}
                </div>
              )}

              {/* Live Preview */}
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[180px] flex items-center">
                <SafeImage
                  key={banImageUrl}
                  src={banImageUrl}
                  alt={banTitle || 'Banner preview'}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/15" />
                <div className="relative z-10 p-6 max-w-lg space-y-2">
                  <div className="text-[11px] font-semibold text-slate-200">
                    {banEyebrow || 'Collection Eyebrow'}
                  </div>
                  <div className="text-xl font-bold text-white leading-tight">
                    {banTitle || 'Your banner headline appears here'}
                  </div>
                  {banSubtitle && (
                    <p className="text-xs text-slate-200 line-clamp-2">
                      {banSubtitle}
                    </p>
                  )}
                  <div className="pt-1">
                    <span
                      className="inline-flex h-8 px-4 rounded-lg text-xs font-semibold text-white items-center"
                      style={{ backgroundColor: storeConfig.accentColor }}
                    >
                      {banCtaLabel || 'Shop Now'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Banner Image Controls */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Banner Image *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={bannerFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleBannerFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={banUploadingImage}
                      onClick={() => bannerFileInputRef.current?.click()}
                      className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>
                        {banUploadingImage ? 'Uploading...' : 'Upload Photo'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerTarget('banner')}
                      className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Media Library</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={
                      PRESET_STUDIO_IMAGES.some((p) => p.url === banImageUrl)
                        ? banImageUrl
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) {
                        setBanImageUrl(e.target.value);
                        setBanUrlInput('');
                      }
                    }}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Choose studio preset...</option>
                    {PRESET_STUDIO_IMAGES.map((p) => (
                      <option key={p.url} value={p.url} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={banUrlInput}
                      onChange={(e) => setBanUrlInput(e.target.value)}
                      placeholder="Or paste /uploads/... or https://..."
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = banUrlInput.trim();
                        if (
                          trimmed.startsWith('https://') ||
                          trimmed.startsWith('http://') ||
                          trimmed.startsWith('/uploads/') ||
                          trimmed.startsWith('/src/assets/')
                        ) {
                          setBanImageUrl(trimmed);
                          setBanError(null);
                        } else {
                          setBanError('Enter a valid http://, https://, or /uploads/ URL.');
                        }
                      }}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      Use URL
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Eyebrow Label
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={banEyebrow}
                    onChange={(e) => setBanEyebrow(e.target.value)}
                    placeholder="e.g. New Workspace & Audio Collection"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Target Category Link
                  </label>
                  <select
                    value={banTargetCategory}
                    onChange={(e) => setBanTargetCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  >
                    <option value="all" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">All Products</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Banner Headline *
                </label>
                <input
                  required
                  type="text"
                  maxLength={120}
                  value={banTitle}
                  onChange={(e) => setBanTitle(e.target.value)}
                  placeholder="e.g. Precision hardware for quiet, focused spaces."
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Subtitle Description
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={banSubtitle}
                  onChange={(e) => setBanSubtitle(e.target.value)}
                  placeholder="Short supporting copy shown below the headline"
                  className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Button Label *
                </label>
                <input
                  required
                  type="text"
                  maxLength={40}
                  value={banCtaLabel}
                  onChange={(e) => setBanCtaLabel(e.target.value)}
                  placeholder="e.g. Shop Electronics"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBannerModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={banSaving}
                  className="h-9 px-4 rounded-lg text-xs font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  {banSaving
                    ? 'Saving...'
                    : editingBanner
                      ? 'Save Banner'
                      : 'Add Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        token={token}
        accentColor={storeConfig.accentColor}
        title={
          pickerTarget === 'logo'
            ? 'Select Header Logo from Media Library'
            : pickerTarget === 'favicon'
              ? 'Select Favicon from Media Library'
              : pickerTarget === 'category'
                ? 'Select Category Image from Media Library'
                : 'Select Banner Image from Media Library'
        }
        onSelect={(url) => {
          if (pickerTarget === 'logo') {
            setCfgLogoUrl(url);
          } else if (pickerTarget === 'favicon') {
            setCfgFaviconUrl(url);
          } else if (pickerTarget === 'category') {
            setCatImageUrl(url);
          } else if (pickerTarget === 'banner') {
            setBanImageUrl(url);
            setBanUrlInput(url);
          }
        }}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
}
