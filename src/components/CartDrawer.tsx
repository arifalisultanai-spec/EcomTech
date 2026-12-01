import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingCart,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import {
  DEFAULT_CURRENCY_CODE,
  STANDARD_SHIPPING_FEE_INR,
  formatCurrency,
} from '../shared/currency';
import type {
  CustomerUser,
  Order,
  PaymentMethod,
  Product,
} from '../shared/types';
import { SafeImage } from './SafeImage';

export interface CartItem {
  key: string;
  product: Product;
  quantity: number;
  selectedOptions: Record<string, string>;
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  currencySymbol: string;
  currencyCode?: string;
  freeShippingThreshold: number;
  accentColor: string;
  currentUser: CustomerUser | null;
  customerToken: string | null;
  initialStep?: 'cart' | 'checkout';
  onClose: () => void;
  onUpdateQty: (key: string, quantity: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
  onRequireLoginForCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  currencySymbol,
  currencyCode = DEFAULT_CURRENCY_CODE,
  freeShippingThreshold,
  accentColor,
  currentUser,
  customerToken,
  initialStep = 'cart',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onRequireLoginForCheckout,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [postalCode, setPostalCode] = useState(currentUser?.postalCode || '');
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash on Delivery' | 'Card on Delivery' | 'Pay Online'
  >('Cash on Delivery');
  const [onlineOption, setOnlineOption] = useState<'card' | 'upi'>('card');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const isLoggedIn = Boolean(currentUser && customerToken);

  useEffect(() => {
    if (currentUser) {
      setFullName((prev) => prev || currentUser.fullName);
      setEmail((prev) => prev || currentUser.email);
      setPhone((prev) => prev || currentUser.phone);
      setAddress((prev) => prev || currentUser.address);
      setCity((prev) => prev || currentUser.city);
      setPostalCode((prev) => prev || currentUser.postalCode);
    }
  }, [currentUser]);

  useEffect(() => {
    if (open && initialStep === 'checkout' && isLoggedIn && items.length > 0) {
      setError(null);
      setStep('checkout');
    }
  }, [open, initialStep, isLoggedIn, items.length]);

  useEffect(() => {
    if (!isLoggedIn) {
      setStep((prev) => (prev === 'checkout' ? 'cart' : prev));
    }
  }, [isLoggedIn]);

  if (!open) return null;

  const subtotal = Number(
    items
      .reduce((sum, item) => sum + item.product.price * item.quantity, 0)
      .toFixed(2)
  );
  const qualifiesFreeShipping =
    subtotal >= freeShippingThreshold || subtotal === 0;
  const shippingFee = qualifiesFreeShipping ? 0 : STANDARD_SHIPPING_FEE_INR;
  const total = Number((subtotal + shippingFee).toFixed(2));
  const amountRemaining = Math.max(0, freeShippingThreshold - subtotal);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    setError(null);
    onClose();
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!isLoggedIn) {
      setStep('cart');
      onRequireLoginForCheckout();
      return;
    }

    let resolvedPaymentMethod: PaymentMethod =
      paymentMethod === 'Pay Online'
        ? onlineOption === 'card'
          ? 'Pay Online (Card)'
          : 'Pay Online (UPI)'
        : paymentMethod;

    if (paymentMethod === 'Pay Online') {
      if (onlineOption === 'card') {
        const digits = cardNumber.replace(/\D/g, '');
        if (cardHolder.trim().length < 2) {
          setError('Please enter the cardholder name.');
          return;
        }
        if (digits.length < 13 || digits.length > 19) {
          setError('Please enter a valid 13–19 digit card number.');
          return;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
          setError('Please enter card expiry in MM/YY format.');
          return;
        }
        if (!/^\d{3,4}$/.test(cardCvv.trim())) {
          setError('Please enter a valid 3 or 4 digit CVV.');
          return;
        }
      } else {
        if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(upiId.trim())) {
          setError('Please enter a valid UPI ID (e.g., alex@okicici).');
          return;
        }
      }
    }

    setSubmitting(true);
    setError(null);
    try {
      const order = await api.createOrder(
        {
          source: 'web',
          paymentMethod: resolvedPaymentMethod,
          customer: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            postalCode: postalCode.trim(),
          },
          items: items.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            selectedOptions: item.selectedOptions,
          })),
          notes: notes.trim(),
        },
        customerToken
      );
      setConfirmedOrder(order);
      setStep('confirmed');
      setCardHolder('');
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setUpiId('');
      onClearCart();
      onOrderCreated(order);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to place order right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 dark:bg-slate-950/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full flex flex-col border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('cart');
                }}
                aria-label="Back to cart"
                className="p-1.5 -ml-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {step === 'cart'
                ? `Shopping Cart (${items.reduce((s, i) => s + i.quantity, 0)})`
                : step === 'checkout'
                  ? 'Delivery & Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-6 py-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                    Order {confirmedOrder.orderNumber} Confirmed —{' '}
                    {confirmedOrder.status}
                  </div>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Saved to the live order queue and immediately visible in the
                    Admin Panel and connected Android clients.
                  </p>
                </div>
              </div>

              <div className="space-y-3 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Delivery Summary
                </div>
                <div className="text-sm text-slate-900 dark:text-slate-100 font-medium">
                  {confirmedOrder.customer.fullName}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                  <div>{confirmedOrder.customer.address}</div>
                  <div>
                    {confirmedOrder.customer.city},{' '}
                    {confirmedOrder.customer.postalCode}
                  </div>
                  <div>{confirmedOrder.customer.phone}</div>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Payment Method</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {confirmedOrder.paymentMethod}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Items ({confirmedOrder.items.length})
                </div>
                {confirmedOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <span className="text-slate-700 dark:text-slate-300 truncate pr-3">
                      {item.quantity} × {item.title}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      {formatCurrency(
                        item.unitPrice * item.quantity,
                        currencySymbol,
                        currencyCode
                      )}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm font-bold text-slate-900 dark:text-slate-100">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      confirmedOrder.total,
                      currencySymbol,
                      currencyCode
                    )}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full h-11 rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                Continue Shopping
              </button>
            </div>
          ) : step === 'cart' ? (
            items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
                  <ShoppingCart className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                    Browse our catalog to add electronics, home goods, apparel,
                    or pantry essentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-sm font-semibold text-white rounded-lg"
                  style={{ backgroundColor: accentColor }}
                >
                  Browse Catalog
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {freeShippingThreshold > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                    {qualifiesFreeShipping ? (
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        Your order qualifies for complimentary express shipping.
                      </span>
                    ) : (
                      <span>
                        Add{' '}
                        <strong className="tabular-nums text-slate-900 dark:text-slate-100">
                          {formatCurrency(
                            amountRemaining,
                            currencySymbol,
                            currencyCode
                          )}
                        </strong>{' '}
                        more for complimentary express shipping.
                      </span>
                    )}
                  </div>
                )}

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item) => {
                    const opts = Object.entries(item.selectedOptions);
                    return (
                      <div key={item.key} className="py-4 flex gap-3.5">
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                          <SafeImage
                            src={item.product.imageUrl}
                            alt={item.product.title}
                            fallbackLabel={item.product.title}
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                                {item.product.title}
                              </h3>
                              <button
                                type="button"
                                aria-label={`Remove ${item.product.title}`}
                                onClick={() => onRemoveItem(item.key)}
                                className="text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 p-1 -mr-1 shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            {opts.length > 0 && (
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {opts.map(([k, v]) => `${k}: ${v}`).join(' · ')}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800">
                              <button
                                type="button"
                                aria-label="Decrease item quantity"
                                onClick={() =>
                                  onUpdateQty(item.key, item.quantity - 1)
                                }
                                className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase item quantity"
                                disabled={item.quantity >= item.product.stock}
                                onClick={() =>
                                  onUpdateQty(item.key, item.quantity + 1)
                                }
                                className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                              {formatCurrency(
                                item.product.price * item.quantity,
                                currencySymbol,
                                currencyCode
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : (
            <form
              id="checkout-form"
              onSubmit={handleSubmitOrder}
              className="space-y-4"
            >
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555-019-2834"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Street Address *
                </label>
                <input
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="410 Market Street, Apt 3C"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    City *
                  </label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Portland"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Postal Code *
                  </label>
                  <input
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="97204"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Payment Method
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      'Cash on Delivery',
                      'Card on Delivery',
                      'Pay Online',
                    ] as const
                  ).map((method) => (
                    <label
                      key={method}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                        paymentMethod === method
                          ? 'border-slate-900 dark:border-slate-300 bg-slate-50 dark:bg-slate-800/80 font-medium text-slate-900 dark:text-slate-100'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{method}</span>
                        {method === 'Pay Online' && (
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            · Card or UPI
                          </span>
                        )}
                      </span>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === method}
                        onChange={() => {
                          setPaymentMethod(method);
                          setError(null);
                        }}
                        className="accent-slate-900 dark:accent-slate-200"
                      />
                    </label>
                  ))}
                </div>

                {paymentMethod === 'Pay Online' && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-3">
                    <div
                      role="tablist"
                      aria-label="Online payment option"
                      className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={onlineOption === 'card'}
                        onClick={() => {
                          setOnlineOption('card');
                          setError(null);
                        }}
                        className={`h-8 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          onlineOption === 'card'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Card</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={onlineOption === 'upi'}
                        onClick={() => {
                          setOnlineOption('upi');
                          setError(null);
                        }}
                        className={`h-8 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          onlineOption === 'upi'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>UPI</span>
                      </button>
                    </div>

                    {onlineOption === 'card' ? (
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Cardholder Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            placeholder="Alex Morgan"
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Card Number *
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            maxLength={23}
                            value={cardNumber}
                            onChange={(e) => {
                              const digits = e.target.value
                                .replace(/\D/g, '')
                                .slice(0, 19);
                              const formatted = digits.replace(
                                /(\d{4})(?=\d)/g,
                                '$1 '
                              );
                              setCardNumber(formatted);
                            }}
                            placeholder="4242 4242 4242 4242"
                            className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Expiry (MM/YY) *
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              required
                              maxLength={5}
                              value={cardExpiry}
                              onChange={(e) => {
                                const digits = e.target.value
                                  .replace(/\D/g, '')
                                  .slice(0, 4);
                                const formatted =
                                  digits.length > 2
                                    ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                                    : digits;
                                setCardExpiry(formatted);
                              }}
                              placeholder="08/29"
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              CVV *
                            </label>
                            <input
                              type="password"
                              inputMode="numeric"
                              required
                              maxLength={4}
                              value={cardCvv}
                              onChange={(e) =>
                                setCardCvv(
                                  e.target.value.replace(/\D/g, '').slice(0, 4)
                                )
                              }
                              placeholder="123"
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          UPI ID *
                        </label>
                        <input
                          type="text"
                          required
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="alex@okicici"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                        />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Supports Google Pay, PhonePe, Paytm, and BHIM UPI IDs.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Delivery Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, drop-off preference..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & CTA */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatCurrency(subtotal, currencySymbol, currencyCode)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Shipping</span>
                <span className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {shippingFee === 0
                    ? 'Complimentary'
                    : formatCurrency(shippingFee, currencySymbol, currencyCode)}
                </span>
              </div>
              <div className="flex items-center justify-between text-base font-bold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatCurrency(total, currencySymbol, currencyCode)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLoggedIn) {
                      onRequireLoginForCheckout();
                      return;
                    }
                    setError(null);
                    setStep('checkout');
                  }}
                  className="w-full h-11 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
                  style={{ backgroundColor: accentColor }}
                >
                  Proceed to Checkout
                </button>
                {!isLoggedIn && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                    Please sign in to continue to Delivery & Checkout.
                  </p>
                )}
              </div>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full h-11 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                style={{ backgroundColor: accentColor }}
              >
                {submitting
                  ? 'Placing Order...'
                  : `Place Order · ${formatCurrency(total, currencySymbol, currencyCode)}`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
