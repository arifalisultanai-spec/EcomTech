import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  MessageSquare,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { formatCurrency } from '../shared/currency';
import type {
  CustomerUser,
  Product,
  ProductReview,
  ProductReviewSummary,
  StoreConfig,
} from '../shared/types';
import { SafeImage } from './SafeImage';

interface ProductDetailsPageProps {
  productIdOrSlug: string;
  storeConfig: StoreConfig;
  favoriteIds: string[];
  currentUser: CustomerUser | null;
  customerToken: string | null;
  orderVersion: number;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    selectedOptions: Record<string, string>
  ) => void;
  onOpenCart: () => void;
  onNavigateProduct: (product: Product) => void;
  onSelectCategory: (slug: string) => void;
  onNavigateLogin: () => void;
  onBackHome: () => void;
}

const EMPTY_SUMMARY: ProductReviewSummary = {
  averageRating: 0,
  totalReviews: 0,
  breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

const RATING_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export function ProductDetailsPage({
  productIdOrSlug,
  storeConfig,
  favoriteIds,
  currentUser,
  customerToken,
  orderVersion,
  onToggleFavorite,
  onAddToCart,
  onOpenCart,
  onNavigateProduct,
  onSelectCategory,
  onNavigateLogin,
  onBackHome,
}: ProductDetailsPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewSummary, setReviewSummary] =
    useState<ProductReviewSummary>(EMPTY_SUMMARY);
  const [canReview, setCanReview] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);

  const [reviewAuthor, setReviewAuthor] = useState(
    currentUser?.fullName || ''
  );
  const [reviewRating, setReviewRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [hoverRating, setHoverRating] = useState<1 | 2 | 3 | 4 | 5 | null>(
    null
  );
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (currentUser?.fullName) {
      setReviewAuthor((prev) => prev || currentUser.fullName);
    }
  }, [currentUser]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setJustAdded(false);
    setActiveImageIndex(0);
    setLightboxOpen(false);
    setStarFilter(null);
    setReviewError(null);
    setReviewSuccess(false);

    api
      .getProductById(productIdOrSlug)
      .then(async (item) => {
        if (cancelled) return;
        setProduct(item);

        const defaults: Record<string, string> = {};
        for (const group of item.variants) {
          if (group.options.length > 0) {
            defaults[group.name] = group.options[0];
          }
        }
        setSelectedOptions(defaults);
        setQuantity(1);

        const [relRes, revRes] = await Promise.allSettled([
          api.getProducts({ category: item.categorySlug, limit: 5 }),
          api.getProductReviews(item.id, customerToken),
        ]);

        if (!cancelled && relRes.status === 'fulfilled') {
          setRelated(
            relRes.value.data.filter((p) => p.id !== item.id).slice(0, 4)
          );
        }
        if (!cancelled && revRes.status === 'fulfilled') {
          setReviews(revRes.value.data);
          setReviewSummary(revRes.value.summary);
          setCanReview(revRes.value.canReview);
        } else if (!cancelled) {
          setReviews([]);
          setReviewSummary(EMPTY_SUMMARY);
          setCanReview(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setProduct(null);
          setError(err instanceof Error ? err.message : 'Product not found.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productIdOrSlug]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    api
      .getProductReviews(product.id, customerToken)
      .then((revRes) => {
        if (cancelled) return;
        setReviews(revRes.data);
        setReviewSummary(revRes.summary);
        setCanReview(revRes.canReview);
      })
      .catch(() => {
        if (!cancelled) setCanReview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product?.id, customerToken, orderVersion]);

  const galleryImages = product
    ? Array.from(
        new Set(
          [
            ...(Array.isArray(product.images) ? product.images : []),
            product.imageUrl,
          ].filter((u): u is string => typeof u === 'string' && Boolean(u.trim()))
        )
      )
    : [];
  const safeImageIndex =
    activeImageIndex < galleryImages.length ? activeImageIndex : 0;

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowLeft' && galleryImages.length > 1) {
        e.preventDefault();
        setActiveImageIndex(
          (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
        );
      } else if (e.key === 'ArrowRight' && galleryImages.length > 1) {
        e.preventDefault();
        setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, galleryImages.length]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-pulse">
          <div className="aspect-[4/3] rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-4 py-4">
            <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-8 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-6 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Product Not Found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {error || 'The requested product could not be located in the catalog.'}
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="h-10 px-5 rounded-lg text-xs font-semibold text-white"
          style={{ backgroundColor: storeConfig.accentColor }}
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0;
  const maxQty = Math.max(1, product.stock);
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : null;

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, quantity, selectedOptions);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 2000);
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setReviewSubmitting(true);
    setReviewError(null);
    setReviewSuccess(false);
    try {
      const res = await api.submitProductReview(
        product.id,
        {
          authorName: reviewAuthor.trim(),
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        },
        customerToken
      );
      setReviews((prev) => [res.data, ...prev]);
      setReviewSummary(res.summary);
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      setStarFilter(null);
      setReviewSuccess(true);
      window.setTimeout(() => setReviewSuccess(false), 3000);
    } catch (err) {
      setReviewError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your review right now.'
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const filteredReviews = starFilter
    ? reviews.filter((r) => r.rating === starFilter)
    : reviews;
  const activeRatingDisplay = hoverRating ?? reviewRating;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
        >
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-slate-900 dark:hover:text-slate-100 font-medium"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onSelectCategory(product.categorySlug)}
            className="hover:text-slate-900 dark:hover:text-slate-100 font-medium"
          >
            {product.categoryName}
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[240px]">
            {product.title}
          </span>
        </nav>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Catalog</span>
        </button>
      </div>

      {/* Main Contiguous Purchase Module */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Sticky Product Gallery */}
        {(() => {
          const safeIndex = safeImageIndex;
          const activeImageUrl = galleryImages[safeIndex] || product.imageUrl;

          return (
            <div
              className="lg:col-span-6 lg:sticky lg:top-24 space-y-3 focus:outline-none"
              tabIndex={galleryImages.length > 1 ? 0 : undefined}
              onKeyDown={(e) => {
                if (galleryImages.length <= 1) return;
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setActiveImageIndex(
                    (safeIndex - 1 + galleryImages.length) %
                      galleryImages.length
                  );
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setActiveImageIndex((safeIndex + 1) % galleryImages.length);
                }
              }}
            >
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 group">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Maximize product image"
                  className="w-full h-full block cursor-zoom-in focus:outline-none"
                >
                  <SafeImage
                    key={activeImageUrl}
                    src={activeImageUrl}
                    alt={product.title}
                    fallbackLabel={product.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Maximize image"
                  className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center transition-colors"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous product image"
                      onClick={() =>
                        setActiveImageIndex(
                          (safeIndex - 1 + galleryImages.length) %
                            galleryImages.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next product image"
                      onClick={() =>
                        setActiveImageIndex(
                          (safeIndex + 1) % galleryImages.length
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-[11px] font-semibold tabular-nums pointer-events-none">
                      {safeIndex + 1} / {galleryImages.length}
                    </div>
                  </>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="space-y-2">
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl.slice(0, 48)}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        aria-label={`View image ${idx + 1} of ${galleryImages.length}`}
                        aria-current={idx === safeIndex}
                        className={`aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 transition-all ${
                          idx === safeIndex
                            ? 'border-slate-900 dark:border-slate-100 ring-1 ring-slate-900/15 dark:ring-slate-100/20'
                            : 'border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <SafeImage
                          src={imgUrl}
                          alt={`${product.title} thumbnail ${idx + 1}`}
                          fallbackLabel={product.title}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Photo {safeIndex + 1} of {galleryImages.length} · Click photo to maximize
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Right: Product Info & Purchase Controls */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{product.sellerName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{product.sku}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance leading-tight">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled =
                    reviewSummary.totalReviews > 0 &&
                    star <= Math.round(reviewSummary.averageRating);
                  return (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        filled
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  );
                })}
              </div>
              {reviewSummary.totalReviews > 0 ? (
                <a
                  href="#customer-reviews"
                  className="font-semibold text-slate-800 dark:text-slate-200 hover:underline underline-offset-4 tabular-nums"
                >
                  {reviewSummary.averageRating.toFixed(1)} ·{' '}
                  {reviewSummary.totalReviews} review
                  {reviewSummary.totalReviews === 1 ? '' : 's'}
                </a>
              ) : (
                <a
                  href="#customer-reviews"
                  className="font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4"
                >
                  {canReview
                    ? 'No reviews yet · Be the first to review'
                    : 'No reviews yet'}
                </a>
              )}
            </div>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(
                  product.price,
                  storeConfig.currencySymbol,
                  storeConfig.currencyCode
                )}
              </span>
              {product.compareAtPrice && (
                <>
                  <span className="text-base text-slate-400 dark:text-slate-500 line-through tabular-nums">
                    {formatCurrency(
                      product.compareAtPrice,
                      storeConfig.currencySymbol,
                      storeConfig.currencyCode
                    )}
                  </span>
                  {discountPct && (
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--store-accent-text)' }}
                    >
                      Save {discountPct}%
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {product.description}
          </p>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              {product.variants.map((group) => (
                <div key={group.name} className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {group.name}:{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      {selectedOptions[group.name]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.options.map((opt) => {
                      const active = selectedOptions[group.name] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [group.name]: opt,
                            }))
                          }
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'text-white border-transparent'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                          }`}
                          style={
                            active
                              ? { backgroundColor: storeConfig.accentColor }
                              : undefined
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Purchase Bar */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                Availability
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  isOutOfStock
                    ? 'text-rose-600 dark:text-rose-400'
                    : product.stock <= 5
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isOutOfStock
                  ? 'Out of stock'
                  : product.stock <= 5
                    ? `Low stock (${product.stock} remaining)`
                    : `In stock (${product.stock} available)`}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center justify-between sm:justify-start border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={isOutOfStock || quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAdd}
                className="flex-1 h-11 px-6 rounded-lg text-sm font-semibold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-40 whitespace-nowrap shrink-0"
                style={{ backgroundColor: storeConfig.accentColor }}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>
                      {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(product.id)}
                aria-label={
                  favoriteIds.includes(product.id)
                    ? `Remove ${product.title} from favorites`
                    : `Add ${product.title} to favorites`
                }
                aria-pressed={favoriteIds.includes(product.id)}
                className="w-11 h-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center shrink-0 transition-colors"
              >
                <Heart
                  className={`w-5 h-5 ${
                    favoriteIds.includes(product.id)
                      ? 'fill-rose-500 text-rose-500'
                      : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
                  }`}
                />
              </button>

              {justAdded && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="h-11 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  View Cart
                </button>
              )}
            </div>
          </div>

          {/* Highlights */}
          {product.highlights.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Product Highlights
              </div>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                {product.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 mt-0.5 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Shipping Note */}
          {storeConfig.freeShippingThreshold > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Complimentary express shipping on orders over{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {formatCurrency(
                  storeConfig.freeShippingThreshold,
                  storeConfig.currencySymbol,
                  storeConfig.currencyCode,
                  0
                )}
              </span>
              . Cash on Delivery, Card on Delivery & Pay Online (Card / UPI)
              supported.
            </div>
          )}
        </div>
      </section>

      {/* Customer Reviews & Ratings */}
      <section
        id="customer-reviews"
        className="pt-10 border-t border-slate-200 dark:border-slate-800 space-y-6 scroll-mt-24"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Customer Reviews & Ratings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Share your experience with {product.title} or read feedback from
              other shoppers.
            </p>
          </div>
          {starFilter !== null && (
            <button
              type="button"
              onClick={() => setStarFilter(null)}
              className="text-xs font-semibold hover:underline underline-offset-4"
              style={{ color: 'var(--store-accent-text)' }}
            >
              Show all ratings
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Rating Breakdown + Write a Review */}
          <div className="lg:col-span-5 space-y-6">
            {/* Rating Breakdown Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                      {reviewSummary.totalReviews > 0
                        ? reviewSummary.averageRating.toFixed(1)
                        : '0.0'}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                      / 5.0
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          reviewSummary.totalReviews > 0 &&
                          star <= Math.round(reviewSummary.averageRating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {reviewSummary.totalReviews}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Total review{reviewSummary.totalReviews === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {([5, 4, 3, 2, 1] as const).map((star) => {
                  const count = reviewSummary.breakdown[star] || 0;
                  const pct =
                    reviewSummary.totalReviews > 0
                      ? Math.round((count / reviewSummary.totalReviews) * 100)
                      : 0;
                  const isFiltered = starFilter === star;
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-pressed={isFiltered}
                      onClick={() =>
                        setStarFilter((prev) => (prev === star ? null : star))
                      }
                      className={`w-full flex items-center gap-3 text-xs py-1 px-2 -mx-2 rounded-lg transition-colors ${
                        isFiltered
                          ? 'bg-slate-100 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="w-11 text-left tabular-nums shrink-0 flex items-center gap-1">
                        <span>{star}</span>
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: storeConfig.accentColor,
                          }}
                        />
                      </div>
                      <span className="w-8 text-right tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Write a Review Form (Only visible after purchasing the item) */}
            {canReview ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Write a Review
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Verified purchase · Rate this product and share your
                    feedback.
                  </p>
                </div>

                <form onSubmit={handleSubmitReview} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Your Rating
                    </label>
                    <div className="flex items-center gap-2">
                      <div
                        className="flex items-center gap-1"
                        onMouseLeave={() => setHoverRating(null)}
                      >
                        {([1, 2, 3, 4, 5] as const).map((star) => {
                          const active = star <= activeRatingDisplay;
                          return (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Rate ${star} out of 5 stars`}
                              onMouseEnter={() => setHoverRating(star)}
                              onClick={() => setReviewRating(star)}
                              className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Star
                                className={`w-6 h-6 transition-colors ${
                                  active
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                        {activeRatingDisplay} / 5 ·{' '}
                        {RATING_LABELS[activeRatingDisplay]}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="review-author"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Your Name *
                    </label>
                    <input
                      id="review-author"
                      type="text"
                      required
                      minLength={2}
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Review Title *
                    </label>
                    <input
                      id="review-title"
                      type="text"
                      required
                      minLength={2}
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Great build quality and everyday comfort"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-comment"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Your Review *
                    </label>
                    <textarea
                      id="review-comment"
                      required
                      minLength={10}
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share details on quality, performance, or fit..."
                      className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 resize-y"
                    />
                  </div>

                  {reviewError && (
                    <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                      {reviewError}
                    </div>
                  )}
                  {reviewSuccess && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
                      Thank you! Your review has been published.
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full h-10 px-5 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                    style={{ backgroundColor: storeConfig.accentColor }}
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Verified Purchase Required
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {currentUser
                    ? 'You can submit a review for this product after purchasing it.'
                    : 'Only customers who have purchased this item can submit a review. Sign in to verify your purchase.'}
                </p>
                {!currentUser && (
                  <button
                    type="button"
                    onClick={onNavigateLogin}
                    className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    Sign In
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Reviews List */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {starFilter
                  ? `${filteredReviews.length} review${filteredReviews.length === 1 ? '' : 's'} with ${starFilter} star${starFilter === 1 ? '' : 's'}`
                  : `${reviews.length} customer review${reviews.length === 1 ? '' : 's'}`}
              </div>
              {starFilter !== null && (
                <button
                  type="button"
                  onClick={() => setStarFilter(null)}
                  className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-4"
                >
                  Clear filter
                </button>
              )}
            </div>

            {filteredReviews.length === 0 ? (
              <div className="py-12 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {starFilter
                    ? `No ${starFilter}-star reviews yet`
                    : 'No reviews yet for this product'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {starFilter
                    ? 'Clear the star filter to see all submitted reviews.'
                    : 'Use the review form on the left to share the first rating.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredReviews.map((rev) => (
                  <article key={rev.id} className="py-5 first:pt-1 last:pb-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`${rev.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {rev.title}
                      </h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {rev.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(rev.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      {rev.verifiedPurchase && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            Verified Purchase
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-0.5">
                      {rev.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products in Category */}
      {related.length > 0 && (
        <section className="pt-10 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              More in {product.categoryName}
            </h2>
            <button
              type="button"
              onClick={() => onSelectCategory(product.categorySlug)}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--store-accent-text)' }}
            >
              View full department
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((rel) => {
              const relFavorited = favoriteIds.includes(rel.id);
              return (
                <article
                  key={rel.id}
                  className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-black/30"
                >
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3">
                    <button
                      type="button"
                      onClick={() => onNavigateProduct(rel)}
                      className="w-full h-full block"
                    >
                      <SafeImage
                        src={rel.imageUrl}
                        alt={rel.title}
                        fallbackLabel={rel.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(rel.id)}
                      aria-label={
                        relFavorited
                          ? `Remove ${rel.title} from favorites`
                          : `Add ${rel.title} to favorites`
                      }
                      aria-pressed={relFavorited}
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-lg bg-white/95 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-sm flex items-center justify-center transition-colors"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          relFavorited
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateProduct(rel)}
                    className="w-full text-left"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mb-1">
                      {rel.sellerName}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 mb-2 hover:underline underline-offset-2">
                      {rel.title}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(
                        rel.price,
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Maximized Product Image Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.title} maximized image`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4 text-white">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">
                {product.title}
              </div>
              {galleryImages.length > 1 && (
                <div className="text-xs text-slate-300 tabular-nums">
                  Photo {safeImageIndex + 1} of {galleryImages.length}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close maximized image"
              className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center max-w-6xl w-full mx-auto my-4 min-h-0"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxOpen(false);
            }}
          >
            <img
              src={galleryImages[safeImageIndex] || product.imageUrl}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] max-w-full w-auto h-auto object-contain rounded-xl shadow-2xl select-none"
            />
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() =>
                    setActiveImageIndex(
                      (safeImageIndex - 1 + galleryImages.length) %
                        galleryImages.length
                    )
                  }
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-white/90 hover:bg-white text-slate-900 shadow-lg flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() =>
                    setActiveImageIndex(
                      (safeImageIndex + 1) % galleryImages.length
                    )
                  }
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg bg-white/90 hover:bg-white text-slate-900 shadow-lg flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="max-w-3xl mx-auto w-full flex items-center justify-center gap-2 overflow-x-auto pb-1">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`lightbox-${imgUrl.slice(0, 48)}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`Select photo ${idx + 1}`}
                  className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                    idx === safeImageIndex
                      ? 'border-white opacity-100'
                      : 'border-white/25 opacity-60 hover:opacity-95'
                  }`}
                >
                  <SafeImage
                    src={imgUrl}
                    alt={`${product.title} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
