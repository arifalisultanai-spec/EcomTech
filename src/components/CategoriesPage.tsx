import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Category, Product, StoreConfig } from '../shared/types';
import { SafeImage } from './SafeImage';

interface CategoriesPageProps {
  storeConfig: StoreConfig;
  categories: Category[];
  onSelectCategory: (slug: string) => void;
  onBackHome: () => void;
}

export function CategoriesPage({
  storeConfig,
  categories,
  onSelectCategory,
  onBackHome,
}: CategoriesPageProps) {
  const [filterText, setFilterText] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCounts, setLoadingCounts] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .getProducts({ limit: 50 })
      .then((res) => {
        if (!cancelled) setProducts(res.data);
      })
      .catch(() => {
        // Non-blocking: counts fall back gracefully
      })
      .finally(() => {
        if (!cancelled) setLoadingCounts(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = categories.filter((cat) => {
    const q = filterText.trim().toLowerCase();
    return (
      !q ||
      cat.name.toLowerCase().includes(q) ||
      cat.description.toLowerCase().includes(q)
    );
  });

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
          <span className="font-semibold text-slate-900 dark:text-slate-100">All Categories</span>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </button>
      </div>

      {/* Page Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            All Product Categories
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Browse {categories.length} departments across{' '}
            {storeConfig.storeName}.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter categories..."
            aria-label="Filter categories"
            className="w-full h-10 pl-9 pr-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500"
          />
        </div>
      </div>

      {/* Categories Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 px-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching categories
          </p>
          <button
            type="button"
            onClick={() => setFilterText('')}
            className="px-4 py-2 text-xs font-semibold text-white rounded-lg"
            style={{ backgroundColor: storeConfig.accentColor }}
          >
            Show All Categories
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:hover:border-slate-700"
              >
                <div>
                  <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <SafeImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      fallbackLabel={cat.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </h2>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {loadingCounts ? '—' : `${count} items`}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold group-hover:underline underline-offset-4"
                    style={{ color: 'var(--store-accent-text)' }}
                  >
                    <span>Browse {cat.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
