import { ArrowLeft, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatCurrency } from '../shared/currency';
import type {
  Category,
  PaginationMeta,
  Product,
  SortOption,
  StoreConfig,
} from '../shared/types';
import { SafeImage } from './SafeImage';

export type CatalogFilter =
  | { type: 'all' }
  | { type: 'featured' }
  | { type: 'deals' }
  | { type: 'category'; slug: string }
  | { type: 'seller'; sellerName: string }
  | { type: 'search'; query: string };

interface CatalogPageProps {
  filter: CatalogFilter;
  storeConfig: StoreConfig;
  categories: Category[];
  addedFeedbackId: string | null;
  favoriteIds: string[];
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onNavigateProduct: (product: Product) => void;
  onBackHome: () => void;
}

export function CatalogPage({
  filter,
  storeConfig,
  categories,
  addedFeedbackId,
  favoriteIds,
  onToggleFavorite,
  onAddToCart,
  onNavigateProduct,
  onBackHome,
}: CatalogPageProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset pagination when filter changes
  const filterKey = JSON.stringify(filter);
  useEffect(() => {
    setPage(1);
    setSortBy('featured');
  }, [filterKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .getProducts({
        q: filter.type === 'search' ? filter.query : undefined,
        category: filter.type === 'category' ? filter.slug : undefined,
        seller: filter.type === 'seller' ? filter.sellerName : undefined,
        featured: filter.type === 'featured' ? true : undefined,
        flashDeal: filter.type === 'deals' ? true : undefined,
        sort: sortBy,
        page,
        limit: 12,
      })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load products.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter, sortBy, page]);

  const matchedCategory =
    filter.type === 'category'
      ? categories.find((c) => c.slug === filter.slug)
      : undefined;

  let pageTitle = 'All Products';
  let pageSubtitle = `Browse the complete ${storeConfig.storeName} catalog.`;

  if (filter.type === 'featured') {
    pageTitle = 'Featured Products';
    pageSubtitle = 'Curated highlights selected across our retail departments.';
  } else if (filter.type === 'deals') {
    pageTitle = storeConfig.saleSectionTitle || 'Flash Deals';
    pageSubtitle =
      storeConfig.saleSectionSubtitle ||
      'Limited-time markdowns and special bundle offers.';
  } else if (filter.type === 'category') {
    pageTitle = matchedCategory?.name || filter.slug;
    pageSubtitle =
      matchedCategory?.description ||
      `Products in the ${pageTitle} department.`;
  } else if (filter.type === 'seller') {
    pageTitle = filter.sellerName;
    pageSubtitle = `All verified items fulfilled by ${filter.sellerName}.`;
  } else if (filter.type === 'search') {
    pageTitle = `Search: "${filter.query}"`;
    pageSubtitle = 'Matching products across titles, categories, and sellers.';
  }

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
          <span className="font-semibold text-slate-900 dark:text-slate-100">{pageTitle}</span>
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

      {/* Page Header + Sort */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {pageTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{pageSubtitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-1">
            Showing {products.length} of {pagination.total} items
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="page-sort"
            className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            Sort by
          </label>
          <select
            id="page-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortOption);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {error ? (
        <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={onBackHome}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            Return Home
          </button>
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
      ) : products.length === 0 ? (
        <div className="py-16 px-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No products found in {pageTitle}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Check back soon or browse other departments from the Home menu.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="px-4 py-2 text-xs font-semibold text-white rounded-lg"
            style={{ backgroundColor: storeConfig.accentColor }}
          >
            Back to Home
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => {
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() =>
              setPage((p) => Math.min(pagination.totalPages, p + 1))
            }
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
