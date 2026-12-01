export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetCategory: string;
  imageUrl: string;
}

export interface VendorSpotlight {
  id: string;
  name: string;
  vertical: string;
  summary: string;
  productCountLabel: string;
  imageUrl: string;
}

export interface StoreConfig {
  storeName: string;
  logoText: string;
  tagline: string;
  logoUrl?: string;
  faviconUrl?: string;
  accentColor: string;
  secondaryColor?: string;
  currencyCode: string;
  currencySymbol: string;
  freeShippingThreshold: number;
  announcementText: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber?: string;
  supportAddress: string;
  metaTitle?: string;
  metaDescription?: string;
  contactSectionTitle?: string;
  contactSectionSubtitle?: string;
  contactEmailLabel?: string;
  contactEmailNote?: string;
  contactPhoneLabel?: string;
  contactPhoneNote?: string;
  contactAddressLabel?: string;
  contactHoursLabel?: string;
  contactHoursValue?: string;
  contactHoursNote?: string;
  contactTrackPrompt?: string;
  heroSlides: HeroSlide[];
  spotlights: VendorSpotlight[];
  saleSectionTitle?: string;
  saleSectionSubtitle?: string;
  latestSectionTitle?: string;
  latestSectionSubtitle?: string;
  latestProductIds?: string[];
}

export interface SiteSettings {
  id?: number;
  site_name: string;
  logo_text: string;
  tagline: string;
  logo_url: string;
  favicon_url: string;
  primary_color: string;
  secondary_color: string;
  support_email: string;
  support_phone: string;
  whatsapp_number: string;
  address: string;
  currency_code: string;
  currency_symbol: string;
  free_shipping_threshold: number;
  announcement_text: string;
  meta_title: string;
  meta_description: string;
  updated_at?: string;
}

export interface PageSection {
  id: string;
  section_key: string;
  title: string;
  subtitle: string;
  description: string;
  button_text: string;
  button_link: string;
  image_url: string;
  mobile_image_url: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MediaAsset {
  id: string;
  file_name: string;
  file_url: string;
  storage_type: 'local' | 'cloud';
  alt_text: string;
  file_size: number;
  mime_type: string;
  uploaded_at: string;
}

export type MenuLocation = 'header' | 'footer_col_1' | 'footer_col_2';

export interface NavigationLink {
  id: string;
  menu_location: MenuLocation;
  label: string;
  url: string;
  display_order: number;
  is_active: boolean;
}

export interface PublicConfigPayload {
  site_settings: SiteSettings;
  navigation_links: NavigationLink[];
  page_sections: PageSection[];
  storeConfig: StoreConfig;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  icon_url?: string;
  banner_url?: string;
  displayOrder: number;
  is_active?: boolean;
  createdAt: string;
}

export interface ProductVariantGroup {
  name: string;
  options: string[];
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  sellerName: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  imageUrl: string;
  images?: string[];
  featured: boolean;
  flashDeal: boolean;
  variants: ProductVariantGroup[];
  highlights: string[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  title: string;
  sellerName: string;
  unitPrice: number;
  quantity: number;
  selectedOptions: Record<string, string>;
  imageUrl: string;
}

export interface OrderCustomer {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export type ProfileSection =
  | 'account'
  | 'address'
  | 'orders'
  | 'refunds'
  | 'wallet';

export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  avatarUrl?: string;
  walletBalance: number;
  favoriteIds?: string[];
  status?: 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface AdminManagedUser extends CustomerUser {
  status: 'active' | 'suspended';
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Card on Delivery'
  | 'Pay Online (Card)'
  | 'Pay Online (UPI)';

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  source: 'web' | 'android';
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface RefundRequest {
  id: string;
  refundNumber: string;
  userId: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  reason: string;
  destination: 'Original Payment Method' | 'TechAiMart Wallet';
  status: 'Requested' | 'Approved' | 'Completed' | 'Rejected';
  createdAt: string;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  reference?: string;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TopCustomerSummary {
  customerKey: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  orderCount: number;
  itemsPurchased: number;
  totalSpent: number;
  lastOrderAt: string;
  isRegistered: boolean;
  avatarUrl?: string;
}

export interface TopProductSummary {
  productId: string;
  sku: string;
  title: string;
  sellerName: string;
  categoryName: string;
  imageUrl: string;
  unitsSold: number;
  orderCount: number;
  totalRevenue: number;
  currentStock: number | null;
}

export interface AdminDashboardData {
  totalProducts: number;
  activeOrders: number;
  totalRevenue: number;
  lowStockCount: number;
  recentOrders: Order[];
  lowStockProducts: Product[];
  topCustomers: TopCustomerSummary[];
  topSellingProducts: TopProductSummary[];
}

export interface ContactMessage {
  id: string;
  ticketNumber: string;
  fullName: string;
  email: string;
  subject: string;
  orderNumber?: string;
  message: string;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  userId?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt: string;
}

export interface ProductReviewSummary {
  averageRating: number;
  totalReviews: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}
