import { ArrowLeft, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatCurrency } from '../shared/currency';
import type { Product, StoreConfig } from '../shared/types';
import { SafeImage } from './SafeImage';

interface FavoritesPageProps {
  storeConfig: StoreConfig;
  isLoggedIn: boolean;
  favoriteIds: string[];
  addedFeedbackId: string | null;
  onRequireLogin: () => void;
  onToggleFavorite: (productId: string) => void;
  onClearFavorites: () => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onNavigateProduct: (product: Product) => void;
  onBrowseAllProducts: () => void;
  onBackHome: () => void;
}

export function FavoritesPage({
  storeConfig,
  isLoggedIn,
  favoriteIds,
  addedFeedbackId,
  onRequireLogin,
  onToggleFavorite,
  onClearFavorites,
  onAddToCart,
  onNavigateProduct,
  onBrowseAllProducts,
  onBackHome,
}: FavoritesPageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(isLoggedIn);

  useEffect(() => {
    if (!isLoggedIn) {
      setProducts([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);

    api
      .getProducts({ limit: 50 })
      .then((res) => {
        if (!cancelled) {
          setProducts(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProducts([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  const favoriteSet = new Set(favoriteIds);
  const favoriteProducts = products.filter((p) => favoriteSet.has(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-slate-900 dark:hover:text-white font-medium"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">Favorites</span>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Favorite Items
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Saved products you selected across {storeConfig.storeName}.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-1">
            {isLoggedIn
              ? `${favoriteProducts.length} saved item${favoriteProducts.length === 1 ? '' : 's'}`
              : 'Sign in required to save favorite items'}
          </p>
        </div>

        {isLoggedIn && favoriteProducts.length > 0 && (
          <button
            type="button"
            onClick={onClearFavorites}
            className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Clear All Favorites
          </button>
        )}
      </div>

      {/* Favorites Grid */}
      {!isLoggedIn ? (
        <div className="py-16 px-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sign in to save favorite products
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Create an account or sign in to add products to your personal
              favorites list across {storeConfig.storeName}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRequireLogin}
              className="h-10 px-5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
              style={{ backgroundColor: storeConfig.accentColor }}
            >
              Sign In / Create Account
            </button>
            <button
              type="button"
              onClick={onBrowseAllProducts}
              className="h-10 px-5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Browse Products
            </button>
          </div>
        </div>
      ) : loading ? (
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
      ) : favoriteProducts.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No favorite items selected yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Tap the heart icon on any product to save it here for quick
              comparison or checkout later.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseAllProducts}
            className="h-10 px-5 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
            style={{ backgroundColor: storeConfig.accentColor }}
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {favoriteProducts.map((product) => {
            const discountPct =
              product.compareAtPrice && product.compareAtPrice > product.price
                ? Math.round(
                    ((product.compareAtPrice - product.price) /
                      product.compareAtPrice) *
                      100
                  )
                : null;
            const isAdded = addedFeedbackId === product.id;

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
                      aria-label={`Remove ${product.title} from favorites`}
                      aria-pressed="true"
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-lg bg-white/95 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-sm flex items-center justify-center text-rose-500 transition-colors"
                    >
                      <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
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
                      backgroundColor: isAdded
                        ? '#059669'
                        : storeConfig.accentColor,
                    }}
                  >
                    {product.stock <= 0
                      ? 'Sold Out'
                      : isAdded
                        ? 'Added'
                        : 'Add to Cart'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
