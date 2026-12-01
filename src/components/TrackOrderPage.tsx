import {
  ArrowLeft,
  CheckCircle2,
  Package,
  Search,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { formatCurrency } from '../shared/currency';
import type { OrderItem, OrderStatus, StoreConfig } from '../shared/types';

interface TrackOrderPageProps {
  storeConfig: StoreConfig;
  initialOrderNumber?: string;
  initialContact?: string;
  onBackHome: () => void;
  onBrowseAllProducts: () => void;
}

interface TrackedOrderResult {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

const PROGRESS_STEPS: Array<{ status: OrderStatus; hint: string }> = [
  { status: 'Pending', hint: 'Order received and awaiting confirmation.' },
  { status: 'Confirmed', hint: 'Packed and queued for carrier pickup.' },
  { status: 'Shipped', hint: 'In transit to your delivery address.' },
  { status: 'Delivered', hint: 'Completed and signed at destination.' },
];

export function TrackOrderPage({
  storeConfig,
  initialOrderNumber,
  initialContact,
  onBackHome,
  onBrowseAllProducts,
}: TrackOrderPageProps) {
  const [orderNumber, setOrderNumber] = useState(
    initialOrderNumber || 'KM-1041'
  );
  const [contact, setContact] = useState(
    initialContact || 'maya.lin@example.com'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrderResult | null>(null);

  const lookupOrder = useCallback(async (ord: string, ctc: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.trackOrder(ord.trim(), ctc.trim());
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderNumber && initialContact) {
      setOrderNumber(initialOrderNumber);
      setContact(initialContact);
      lookupOrder(initialOrderNumber, initialContact);
    }
  }, [initialOrderNumber, initialContact, lookupOrder]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    lookupOrder(orderNumber, contact);
  };

  const activeIdx = result
    ? PROGRESS_STEPS.findIndex((s) => s.status === result.status)
    : -1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-slate-900 dark:hover:text-slate-100 font-medium"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Track Order
          </span>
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
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          Track Your Order
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Enter your order reference and the email address or phone number used
          at checkout to check live fulfillment progress and your itemized
          receipt.
        </p>
      </div>

      {/* 2-Column Lookup & Live Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Lookup Form */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Order Verification
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Both web storefront and mobile app orders are tracked here.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="track-order-number"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Order Number
              </label>
              <input
                id="track-order-number"
                required
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="KM-1041"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="track-order-contact"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Checkout Email or Phone
              </label>
              <input
                id="track-order-contact"
                required
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Email or last 4+ digits of phone"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>

            {error && (
              <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 px-5 rounded-lg text-sm font-semibold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
              style={{ backgroundColor: storeConfig.accentColor }}
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Looking up order...' : 'Check Status'}</span>
            </button>
          </form>

          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Need help?
            </div>
            <p>
              Reach {storeConfig.storeName} support at{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {storeConfig.contactEmail}
              </span>{' '}
              or{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {storeConfig.contactPhone}
              </span>
              .
            </p>
          </div>
        </section>

        {/* Order Status Result */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          {result ? (
            <div className="space-y-6">
              {/* Top Summary */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Order Reference
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {result.orderNumber}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Placed{' '}
                    {new Date(result.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {' · '}Updated{' '}
                    {new Date(result.updatedAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>

                <div className="sm:text-right space-y-1">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Current Status
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-base font-bold ${
                      result.status === 'Cancelled'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {result.status === 'Cancelled' ? (
                      <XCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{result.status}</span>
                  </div>
                </div>
              </div>

              {/* 4-Step Progress Tracker */}
              {result.status === 'Cancelled' ? (
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                  This order was cancelled. If you have questions about billing
                  or replacement items, contact{' '}
                  <span className="font-semibold">
                    {storeConfig.contactEmail}
                  </span>
                  .
                </div>
              ) : (
                <div className="space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Fulfillment Progress
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {PROGRESS_STEPS.map((step, idx) => {
                      const reached = idx <= activeIdx;
                      const current = idx === activeIdx;
                      return (
                        <div key={step.status} className="space-y-2">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? '' : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                            style={
                              reached
                                ? { backgroundColor: storeConfig.accentColor }
                                : undefined
                            }
                          />
                          <div
                            className={`text-xs font-semibold flex items-center gap-1.5 ${
                              reached
                                ? 'text-slate-900 dark:text-slate-100'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {reached && (
                              <CheckCircle2
                                className="w-3.5 h-3.5 shrink-0"
                                style={{
                                  color: current
                                    ? 'var(--store-accent-text)'
                                    : undefined,
                                }}
                              />
                            )}
                            <span>{step.status}</span>
                          </div>
                          <p
                            className={`text-[11px] leading-snug ${
                              reached
                                ? 'text-slate-600 dark:text-slate-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {step.hint}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Itemized Receipt */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Items ({result.items.length})</span>
                  <span className="text-slate-500 dark:text-slate-400 font-normal">
                    Payment: {result.paymentMethod}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {result.items.map((item, idx) => {
                    const optionEntries = Object.entries(
                      item.selectedOptions || {}
                    );
                    return (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="py-3 flex items-start justify-between gap-4 text-sm"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {item.quantity} × {item.title}
                          </div>
                          {optionEntries.length > 0 && (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {optionEntries
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(' · ')}
                            </div>
                          )}
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatCurrency(
                              item.unitPrice,
                              storeConfig.currencySymbol,
                              storeConfig.currencyCode
                            )}{' '}
                            each
                          </div>
                        </div>

                        <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                          {formatCurrency(
                            item.unitPrice * item.quantity,
                            storeConfig.currencySymbol,
                            storeConfig.currencyCode
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(
                        result.subtotal,
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>Shipping</span>
                    <span className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {result.shippingFee === 0
                        ? 'Complimentary'
                        : formatCurrency(
                            result.shippingFee,
                            storeConfig.currencySymbol,
                            storeConfig.currencyCode
                          )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-base font-bold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span>Order Total</span>
                    <span className="tabular-nums">
                      {formatCurrency(
                        result.total,
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
                  <Package className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Ready to Check Your Shipment
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
                    Submit your order number and checkout contact on the left to
                    view live dispatch status, delivery progress, and itemized
                    pricing.
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PROGRESS_STEPS.map((step, i) => (
                  <div key={step.status} className="space-y-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      0{i + 1}. {step.status}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {step.hint}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onBrowseAllProducts}
                  className="text-xs font-semibold hover:underline underline-offset-4"
                  style={{ color: 'var(--store-accent-text)' }}
                >
                  Continue browsing products
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
