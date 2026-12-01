import { ArrowRight, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatCurrency } from '../shared/currency';
import type {
  Category,
  PageSection,
  Product,
  StoreConfig,
} from '../shared/types';
import { SafeImage } from './SafeImage';

interface StorefrontViewProps {
  storeConfig: StoreConfig;
  pageSections?: PageSection[];
  categories: Category[];
  addedFeedbackId: string | null;
  favoriteIds: string[];
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onNavigateProduct: (product: Product) => void;
  onNavigateCategoryPage: (slug: string) => void;
  onNavigateAllProducts: () => void;
  onNavigateDeals: () => void;
  onNavigateCategories: () => void;
  onNavigateUrl?: (url: string) => void;
}

export function StorefrontView({
  storeConfig,
  pageSections = [],
  categories,
  addedFeedbackId,
  favoriteIds,
  onToggleFavorite,
  onAddToCart,
  onNavigateProduct,
  onNavigateCategoryPage,
  onNavigateAllProducts,
  onNavigateDeals,
  onNavigateCategories,
  onNavigateUrl,
}: StorefrontViewProps) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [latestProducts, setLatestProducts] = useState<Product[]>([]);
  const [saleProducts, setSaleProducts] = useState<Product[]>([]);
  const [loadingSections, setLoadingSections] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoadingSections(true);
    Promise.all([
      api.getProducts({ latest: true, limit: 24 }),
      api.getProducts({ flashDeal: true, sort: 'newest', limit: 24 }),
    ])
      .then(([latestRes, saleRes]) => {
        if (cancelled) return;
        setLatestProducts(latestRes.data);
        setSaleProducts(saleRes.data);
      })
      .catch(() => {
        if (!cancelled) {
          setLatestProducts([]);
          setSaleProducts([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSections(false);
      });
    return () => {
      cancelled = true;
    };
  }, [storeConfig.latestProductIds]);

  // Build active hero slides from page_sections (supporting mobile_image_url) or fallback to storeConfig.heroSlides
  const heroSections = pageSections.filter(
    (s) => s.section_key === 'hero_banner' && s.is_active
  );
  const slides =
    heroSections.length > 0
      ? heroSections.map((s) => ({
          id: s.id,
          eyebrow: s.subtitle,
          title: s.title,
          subtitle: s.description,
          ctaLabel: s.button_text || 'Shop Now',
          buttonLink: s.button_link || '/catalog',
          targetCategory: s.button_link.startsWith('/catalog/')
            ? s.button_link.slice('/catalog/'.length)
            : 'all',
          imageUrl: s.image_url,
          mobileImageUrl: s.mobile_image_url || s.image_url,
        }))
      : storeConfig.heroSlides.map((s) => ({
          ...s,
          buttonLink:
            s.targetCategory === 'all'
              ? '/catalog'
              : `/catalog/${s.targetCategory}`,
          mobileImageUrl: s.imageUrl,
        }));

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[heroIndex] || slides[0];
  const aboutSection = pageSections.find(
    (s) => s.section_key === 'about_us' && s.is_active
  );
  const saleSectionCms = pageSections.find(
    (s) => s.section_key === 'sale_section' && s.is_active
  );
  const latestSectionCms = pageSections.find(
    (s) => s.section_key === 'latest_section' && s.is_active
  );

  const renderProductCard = (product: Product) => {
    const discountPct =
      product.compareAtPrice && product.compareAtPrice > product.price
        ? Math.round(
            ((product.compareAtPrice - product.price) /
              product.compareAtPrice) *
              100
          )
        : null;
    const isAdded = addedFeedbackId === product.id;
    const isFavorited = favoriteIds.includes(product.id);

    return (
      <article
        key={product.id}
        className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-slate-700"
      >
        <div>
          <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3.5">
            <button
              type="button"
              onClick={() => onNavigateProduct(product)}
              className="w-full h-full block focus-visible:outline-2"
            >
              <SafeImage
                src={product.imageUrl}
                alt={product.title}
                fallbackLabel={product.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(product.id)}
              aria-label={
                isFavorited
                  ? `Remove ${product.title} from favorites`
                  : `Add ${product.title} to favorites`
              }
              aria-pressed={isFavorited}
              className="absolute top-2.5 right-2.5 w-9 h-9 rounded-lg bg-white/95 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-sm flex items-center justify-center transition-colors"
            >
              <Heart
                className={`w-4 h-4 ${
                  isFavorited
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="truncate">
              {product.categoryName} · {product.sellerName}
            </span>
            {discountPct ? (
              <span
                className="font-semibold shrink-0"
                style={{ color: 'var(--store-accent-text)' }}
              >
                Save {discountPct}%
              </span>
            ) : product.featured ? (
              <span className="font-medium text-slate-600 dark:text-slate-300 shrink-0">
                Featured
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onNavigateProduct(product)}
            className="text-left text-base font-semibold text-slate-900 dark:text-slate-100 hover:underline underline-offset-2 leading-snug line-clamp-2"
          >
            {product.title}
          </button>
        </div>

        <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-bold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(
                  product.price,
                  storeConfig.currencySymbol,
                  storeConfig.currencyCode
                )}
              </span>
              {product.compareAtPrice && (
                <span className="text-xs text-slate-400 dark:text-slate-500 line-through tabular-nums">
                  {formatCurrency(
                    product.compareAtPrice,
                    storeConfig.currencySymbol,
                    storeConfig.currencyCode
                  )}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {product.stock <= 0
                ? 'Out of stock'
                : product.stock <= 5
                  ? `Only ${product.stock} left`
                  : 'In stock'}
            </div>
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => onAddToCart(product, 1)}
            className="h-9 px-3.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-40 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: isAdded ? '#059669' : storeConfig.accentColor,
            }}
          >
            {product.stock <= 0 ? 'Sold Out' : isAdded ? 'Added' : 'Add to Cart'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <>
      {/* Section 1: Hero Slider */}
      {currentSlide && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[380px] sm:min-h-[440px] flex items-center">
            <SafeImage
              src={currentSlide.imageUrl}
              alt={currentSlide.title}
              fallbackLabel={currentSlide.title}
              className="hidden md:block absolute inset-0 w-full h-full object-cover"
            />
            <SafeImage
              src={currentSlide.mobileImageUrl || currentSlide.imageUrl}
              alt={currentSlide.title}
              fallbackLabel={currentSlide.title}
              className="block md:hidden absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/15" />

            <div className="relative z-10 p-8 sm:p-12 lg:p-16 max-w-2xl space-y-5">
              <div className="text-xs font-semibold tracking-wide text-slate-200">
                {currentSlide.eyebrow}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12] text-balance">
                {currentSlide.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-lg">
                {currentSlide.subtitle}
              </p>
              <div className="pt-1 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateUrl
                      ? onNavigateUrl(currentSlide.buttonLink)
                      : onNavigateCategoryPage(currentSlide.targetCategory)
                  }
                  className="h-11 px-6 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() =>
                    setHeroIndex(
                      (prev) => (prev - 1 + slides.length) % slides.length
                    )
                  }
                  className="absolute left-3 sm:left-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-10 h-10 rounded-lg bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center shadow-sm transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() =>
                    setHeroIndex((prev) => (prev + 1) % slides.length)
                  }
                  className="absolute right-3 sm:right-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-10 h-10 rounded-lg bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 flex items-center justify-center shadow-sm transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Show slide ${idx + 1}`}
                      onClick={() => setHeroIndex(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === heroIndex
                          ? 'w-8 bg-white'
                          : 'w-3 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Section 2: Horizontal Category Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Shop by Category
          </h2>
          <button
            type="button"
            onClick={onNavigateCategories}
            className="text-xs font-semibold hover:underline underline-offset-4 inline-flex items-center gap-1"
            style={{ color: 'var(--store-accent-text)' }}
          >
            <span>View all categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigateCategoryPage(cat.slug)}
              className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 transition-all hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700"
            >
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {cat.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                {cat.description}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Optional Dynamic About Us / Brand Story CMS Section */}
      {aboutSection && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {aboutSection.image_url && (
              <div className="lg:col-span-5 min-h-[220px] bg-slate-100 dark:bg-slate-800">
                <SafeImage
                  src={aboutSection.image_url}
                  alt={aboutSection.title}
                  fallbackLabel={aboutSection.title}
                  className="hidden md:block w-full h-full object-cover"
                />
                <SafeImage
                  src={aboutSection.mobile_image_url || aboutSection.image_url}
                  alt={aboutSection.title}
                  fallbackLabel={aboutSection.title}
                  className="block md:hidden w-full h-full object-cover"
                />
              </div>
            )}
            <div
              className={`${
                aboutSection.image_url ? 'lg:col-span-7' : 'lg:col-span-12'
              } p-6 sm:p-8 flex flex-col justify-center space-y-3`}
            >
              {aboutSection.subtitle && (
                <div
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--store-accent-text)' }}
                >
                  {aboutSection.subtitle}
                </div>
              )}
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {aboutSection.title}
              </h2>
              {aboutSection.description && (
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                  {aboutSection.description}
                </p>
              )}
              {aboutSection.button_text && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateUrl
                        ? onNavigateUrl(aboutSection.button_link || '/catalog')
                        : onNavigateAllProducts()
                    }
                    className="h-9 px-4 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    style={{ backgroundColor: storeConfig.accentColor }}
                  >
                    <span>{aboutSection.button_text}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Sale UPTO 50% OFF (8 Products) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {saleSectionCms?.title ||
                storeConfig.saleSectionTitle ||
                'Sale UPTO 50% OFF'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {saleSectionCms?.description ||
                storeConfig.saleSectionSubtitle ||
                'Limited-time markdowns up to 50% off on 8 selected items across the store.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              saleSectionCms?.button_link && onNavigateUrl
                ? onNavigateUrl(saleSectionCms.button_link)
                : onNavigateDeals()
            }
            className="text-xs font-semibold hover:underline underline-offset-4 inline-flex items-center gap-1 shrink-0"
            style={{ color: 'var(--store-accent-text)' }}
          >
            <span>{saleSectionCms?.button_text || 'View all sale items'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadingSections ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 animate-pulse"
              >
                <div className="aspect-[4/3] rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
                <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
                <div className="h-4 w-1/3 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {saleProducts.map(renderProductCard)}
          </div>
        )}
      </section>

      {/* Section 4: Latest Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {latestSectionCms?.title ||
                storeConfig.latestSectionTitle ||
                'Latest Collection'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {latestSectionCms?.description ||
                storeConfig.latestSectionSubtitle ||
                'Newest arrivals across electronics, home kitchen, apparel, wellness, and pantry.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              latestSectionCms?.button_link && onNavigateUrl
                ? onNavigateUrl(latestSectionCms.button_link)
                : onNavigateAllProducts()
            }
            className="text-xs font-semibold hover:underline underline-offset-4 inline-flex items-center gap-1 shrink-0"
            style={{ color: 'var(--store-accent-text)' }}
          >
            <span>
              {latestSectionCms?.button_text || 'Browse all products'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadingSections ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 animate-pulse"
              >
                <div className="aspect-[4/3] rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
                <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
                <div className="h-4 w-1/3 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {latestProducts.map(renderProductCard)}
          </div>
        )}
      </section>
    </>
  );
}
