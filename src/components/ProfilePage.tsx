import {
  ArrowLeft,
  Camera,
  Check,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { api } from '../lib/api';
import { formatCurrency } from '../shared/currency';
import type {
  CustomerUser,
  Order,
  ProfileSection,
  RefundRequest,
  StoreConfig,
  WalletTransaction,
} from '../shared/types';

interface ProfilePageProps {
  storeConfig: StoreConfig;
  user: CustomerUser;
  token: string;
  activeSection: ProfileSection;
  onSelectSection: (section: ProfileSection) => void;
  onUserUpdated: (user: CustomerUser) => void;
  onLogout: () => void;
  onTrackOrder: (orderNumber: string, contact: string) => void;
  onBrowseProducts: () => void;
  onBackHome: () => void;
}

const SECTION_TABS: Array<{ id: ProfileSection; label: string }> = [
  { id: 'account', label: 'Account' },
  { id: 'address', label: 'Address' },
  { id: 'orders', label: 'Orders' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'wallet', label: 'Wallet' },
];

function resizeProfileImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas image processing unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export function ProfilePage({
  storeConfig,
  user,
  token,
  activeSection,
  onSelectSection,
  onUserUpdated,
  onLogout,
  onTrackOrder,
  onBrowseProducts,
  onBackHome,
}: ProfilePageProps) {
  // Account & Address shared fields
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [city, setCity] = useState(user.city);
  const [postalCode, setPostalCode] = useState(user.postalCode);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Avatar upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSaved, setPwSaved] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Refunds
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [loadingRefunds, setLoadingRefunds] = useState(true);
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundDestination, setRefundDestination] = useState<
    'Original Payment Method' | 'TechAiMart Wallet'
  >('TechAiMart Wallet');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refundSuccess, setRefundSuccess] = useState<string | null>(null);

  // Wallet
  const [walletBalance, setWalletBalance] = useState(user.walletBalance || 0);
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>([]);
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [topUpAmount, setTopUpAmount] = useState('1000');
  const [topUpMethod, setTopUpMethod] = useState<'Card' | 'UPI'>('Card');
  const [topUpSubmitting, setTopUpSubmitting] = useState(false);
  const [topUpError, setTopUpError] = useState<string | null>(null);
  const [topUpSuccess, setTopUpSuccess] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user.fullName);
    setPhone(user.phone);
    setAddress(user.address);
    setCity(user.city);
    setPostalCode(user.postalCode);
    setWalletBalance(user.walletBalance || 0);
    setAvatarFailed(false);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setLoadingOrders(true);
    setLoadingRefunds(true);
    setLoadingWallet(true);

    api
      .getCustomerOrders(token)
      .then((list) => {
        if (!cancelled) setOrders(list);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingOrders(false);
      });

    api
      .getCustomerRefunds(token)
      .then((list) => {
        if (!cancelled) setRefunds(list);
      })
      .catch(() => {
        if (!cancelled) setRefunds([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingRefunds(false);
      });

    api
      .getCustomerWallet(token)
      .then((data) => {
        if (!cancelled) {
          setWalletBalance(data.balance);
          setWalletTxs(data.transactions);
        }
      })
      .catch(() => {
        if (!cancelled) setWalletTxs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingWallet(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSavedNotice(false);
    try {
      const updated = await api.updateCustomerProfile(token, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
      });
      onUserUpdated(updated);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save details.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setAvatarError('Please choose a PNG, JPG, WebP, or GIF image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Image file must be smaller than 5 MB.');
      return;
    }

    setAvatarUploading(true);
    setAvatarError(null);
    try {
      const dataUrl = await resizeProfileImage(file);
      const updated = await api.updateCustomerProfile(token, {
        avatarUrl: dataUrl,
      });
      setAvatarFailed(false);
      onUserUpdated(updated);
    } catch (err) {
      setAvatarError(
        err instanceof Error
          ? err.message
          : 'Unable to update profile image right now.'
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarUploading(true);
    setAvatarError(null);
    try {
      const updated = await api.updateCustomerProfile(token, {
        avatarUrl: '',
      });
      setAvatarFailed(false);
      onUserUpdated(updated);
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : 'Unable to remove profile image.'
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSaved(false);
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await api.changeCustomerPassword(token, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwSaved(true);
      window.setTimeout(() => setPwSaved(false), 3000);
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setPwSaving(false);
    }
  };

  const eligibleOrdersForRefund = orders.filter(
    (ord) =>
      ord.status !== 'Cancelled' &&
      !refunds.some((r) => r.orderId === ord.id && r.status !== 'Rejected')
  );

  const handleRequestRefund = async (e: FormEvent) => {
    e.preventDefault();
    setRefundError(null);
    setRefundSuccess(null);
    const chosenId = refundOrderId || eligibleOrdersForRefund[0]?.id || '';
    if (!chosenId) {
      setRefundError('Select an eligible order to request a refund.');
      return;
    }

    setRefundSubmitting(true);
    try {
      const res = await api.requestCustomerRefund(token, {
        orderId: chosenId,
        reason: refundReason.trim(),
        destination: refundDestination,
      });
      setRefunds((prev) => [res.data, ...prev]);
      onUserUpdated(res.user);
      setWalletBalance(res.user.walletBalance);
      if (refundDestination === 'TechAiMart Wallet') {
        const walletData = await api.getCustomerWallet(token);
        setWalletBalance(walletData.balance);
        setWalletTxs(walletData.transactions);
      }
      setRefundOrderId('');
      setRefundReason('');
      setRefundSuccess(
        `Refund ${res.data.refundNumber} submitted (${res.data.status}).`
      );
    } catch (err) {
      setRefundError(
        err instanceof Error ? err.message : 'Unable to submit refund request.'
      );
    } finally {
      setRefundSubmitting(false);
    }
  };

  const handleTopUp = async (e: FormEvent) => {
    e.preventDefault();
    setTopUpError(null);
    setTopUpSuccess(null);
    const numericAmount = Number(topUpAmount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 100000) {
      setTopUpError('Enter a top-up amount between 1 and 1,00,000.');
      return;
    }

    setTopUpSubmitting(true);
    try {
      const res = await api.topUpCustomerWallet(token, {
        amount: numericAmount,
        method: topUpMethod,
      });
      setWalletBalance(res.balance);
      setWalletTxs((prev) => [res.transaction, ...prev]);
      onUserUpdated(res.user);
      setTopUpSuccess(
        `Added ${formatCurrency(res.transaction.amount, storeConfig.currencySymbol, storeConfig.currencyCode)} via ${topUpMethod}.`
      );
    } catch (err) {
      setTopUpError(
        err instanceof Error ? err.message : 'Unable to add wallet funds.'
      );
    } finally {
      setTopUpSubmitting(false);
    }
  };

  const activeLabel =
    SECTION_TABS.find((t) => t.id === activeSection)?.label || 'Account';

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
          <button
            type="button"
            onClick={() => onSelectSection('account')}
            className="hover:text-slate-900 dark:hover:text-white font-medium"
          >
            My Profile
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-900 dark:text-white">{activeLabel}</span>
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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
            {user.avatarUrl && !avatarFailed ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {user.fullName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user.email} · Wallet Balance:{' '}
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(
                  walletBalance,
                  storeConfig.currencySymbol,
                  storeConfig.currencyCode
                )}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        {SECTION_TABS.map((tab) => {
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSection(tab.id)}
              className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Section Content */}
      {activeSection === 'account' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Account Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Update your profile photo and personal contact information.
              </p>
            </div>

            {/* Profile Photo Upload */}
            <div className="pb-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center overflow-hidden shrink-0">
                {user.avatarUrl && !avatarFailed ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-7 h-7" />
                )}
              </div>

              <div className="space-y-2 min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Profile Photo
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarFileSelected}
                    className="hidden"
                    aria-label="Upload profile photo"
                  />
                  <button
                    type="button"
                    disabled={avatarUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>
                      {avatarUploading
                        ? 'Updating...'
                        : user.avatarUrl
                          ? 'Change Image'
                          : 'Upload Image'}
                    </span>
                  </button>
                  {user.avatarUrl && (
                    <button
                      type="button"
                      disabled={avatarUploading}
                      onClick={handleRemoveAvatar}
                      className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                {avatarError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{avatarError}</p>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label
                  htmlFor="profile-fullname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Full Name *
                </label>
                <input
                  id="profile-fullname"
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Email Address
                </label>
                <input
                  id="profile-email"
                  disabled
                  type="email"
                  value={user.email}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-500 dark:text-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555-019-2834"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              {saveError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  {saveError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: savedNotice
                    ? '#059669'
                    : storeConfig.accentColor,
                }}
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Account Saved</span>
                  </>
                ) : (
                  <span>{saving ? 'Saving...' : 'Save Account'}</span>
                )}
              </button>
            </form>
          </section>

          <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Password & Security
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Member since{' '}
                {new Date(user.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
                . Update your sign-in password below.
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label
                  htmlFor="pw-current"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Current Password
                </label>
                <input
                  id="pw-current"
                  required
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pw-new"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    New Password
                  </label>
                  <input
                    id="pw-new"
                    required
                    minLength={8}
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 chars"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pw-confirm"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="pw-confirm"
                    required
                    minLength={8}
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              </div>

              {pwError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  {pwError}
                </div>
              )}

              <button
                type="submit"
                disabled={pwSaving}
                className={`h-10 px-5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 ${
                  pwSaved
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
                }`}
              >
                {pwSaved ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Password Updated</span>
                  </>
                ) : (
                  <span>{pwSaving ? 'Updating...' : 'Update Password'}</span>
                )}
              </button>
            </form>
          </section>
        </div>
      )}

      {activeSection === 'address' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Delivery Address
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Used to automatically prefill Delivery & Checkout when placing
                orders.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label
                  htmlFor="addr-street"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Street Address *
                </label>
                <input
                  id="addr-street"
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="410 Market Street, Apt 3C"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="addr-city"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    City *
                  </label>
                  <input
                    id="addr-city"
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Portland"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-postal"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Postal Code *
                  </label>
                  <input
                    id="addr-postal"
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="97204"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="addr-phone"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Delivery Contact Phone
                </label>
                <input
                  id="addr-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555-019-2834"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              {saveError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  {saveError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-lg text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: savedNotice
                    ? '#059669'
                    : storeConfig.accentColor,
                }}
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Address Saved</span>
                  </>
                ) : (
                  <span>{saving ? 'Saving...' : 'Save Address'}</span>
                )}
              </button>
            </form>
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Default Shipping Destination
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Primary saved address</p>
              </div>
            </div>

            {user.address || user.city || user.postalCode ? (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 space-y-1">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {user.fullName}
                </div>
                {user.address && <div>{user.address}</div>}
                {(user.city || user.postalCode) && (
                  <div>
                    {user.city}
                    {user.city && user.postalCode ? ', ' : ''}
                    {user.postalCode}
                  </div>
                )}
                {user.phone && (
                  <div className="text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                    {user.phone}
                  </div>
                )}
              </div>
            ) : (
              <p className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                No shipping address saved yet. Add your street address, city,
                and postal code on the left for faster checkout.
              </p>
            )}
          </section>
        </div>
      )}

      {activeSection === 'orders' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your Orders</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {loadingOrders
                  ? 'Loading your orders...'
                  : `${orders.length} order${orders.length === 1 ? '' : 's'} placed while signed in`}
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseProducts}
              className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Browse Catalog
            </button>
          </div>

          {loadingOrders ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center space-y-3 border-t border-slate-100 dark:border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <Package className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No orders in your account yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Orders you place while signed in appear here with live
                  fulfillment tracking.
                </p>
              </div>
              <button
                type="button"
                onClick={onBrowseProducts}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: storeConfig.accentColor }}
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {orders.map((ord) => {
                const alreadyRequested = refunds.some(
                  (r) => r.orderId === ord.id && r.status !== 'Rejected'
                );
                return (
                  <div
                    key={ord.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                        <span>{ord.orderNumber}</span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            ord.status === 'Cancelled'
                              ? 'text-rose-700 dark:text-rose-400'
                              : ord.status === 'Delivered'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {new Date(ord.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        · {ord.items.length} item
                        {ord.items.length === 1 ? '' : 's'} ·{' '}
                        {ord.paymentMethod}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(
                          ord.total,
                          storeConfig.currencySymbol,
                          storeConfig.currencyCode
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onTrackOrder(
                            ord.orderNumber,
                            ord.customer.email || ord.customer.phone
                          )
                        }
                        className="text-xs font-semibold hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                        style={{ color: 'var(--store-accent-text)' }}
                      >
                        Track Order
                      </button>
                      {ord.status !== 'Cancelled' && !alreadyRequested && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundOrderId(ord.id);
                            onSelectSection('refunds');
                          }}
                          className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                        >
                          Request Refund
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeSection === 'refunds' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* New Refund Request */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Request a Refund
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose an order and credit destination. Wallet refunds credit
                instantly.
              </p>
            </div>

            {eligibleOrdersForRefund.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                No eligible orders available for a new refund request. Orders
                placed while signed in can be refunded here.
              </div>
            ) : (
              <form onSubmit={handleRequestRefund} className="space-y-4">
                <div>
                  <label
                    htmlFor="refund-order-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Order *
                  </label>
                  <select
                    id="refund-order-select"
                    value={refundOrderId || eligibleOrdersForRefund[0]?.id || ''}
                    onChange={(e) => setRefundOrderId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  >
                    {eligibleOrdersForRefund.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        {ord.orderNumber} —{' '}
                        {formatCurrency(
                          ord.total,
                          storeConfig.currencySymbol,
                          storeConfig.currencyCode
                        )}{' '}
                        ({ord.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Refund Destination
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        'TechAiMart Wallet',
                        'Original Payment Method',
                      ] as const
                    ).map((dest) => (
                      <label
                        key={dest}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          refundDestination === dest
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span>
                          {dest === 'TechAiMart Wallet'
                            ? 'TechAiMart Wallet (Instant Credit)'
                            : 'Original Payment Method (3–5 days)'}
                        </span>
                        <input
                          type="radio"
                          name="refundDestination"
                          checked={refundDestination === dest}
                          onChange={() => setRefundDestination(dest)}
                          className="accent-slate-900 dark:accent-slate-200"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="refund-reason"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Reason *
                  </label>
                  <textarea
                    id="refund-reason"
                    required
                    minLength={5}
                    rows={3}
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Item arrived damaged, wrong variant, or changed mind..."
                    className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                  />
                </div>

                {refundError && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                    {refundError}
                  </div>
                )}
                {refundSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                    {refundSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={refundSubmitting}
                  className="w-full h-10 px-4 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  {refundSubmitting ? 'Submitting...' : 'Submit Refund Request'}
                </button>
              </form>
            )}
          </section>

          {/* Refund History */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Refund History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {loadingRefunds
                  ? 'Loading refunds...'
                  : `${refunds.length} refund request${refunds.length === 1 ? '' : 's'}`}
              </p>
            </div>

            {loadingRefunds ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800" />
              </div>
            ) : refunds.length === 0 ? (
              <div className="py-10 text-center space-y-2 border-t border-slate-100 dark:border-slate-800">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No refund requests yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Submitted refund requests and their status appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                {refunds.map((refItem) => (
                  <div
                    key={refItem.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                        <span>{refItem.refundNumber}</span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Order {refItem.orderNumber}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            refItem.status === 'Completed'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : refItem.status === 'Rejected'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {refItem.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {refItem.destination} · {refItem.reason}
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(
                          refItem.amount,
                          storeConfig.currencySymbol,
                          storeConfig.currencyCode
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {new Date(refItem.createdAt).toLocaleDateString(
                          undefined,
                          {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          }
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeSection === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Wallet Balance & Top-Up */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Available Balance
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(
                    walletBalance,
                    storeConfig.currencySymbol,
                    storeConfig.currencyCode
                  )}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
            </div>

            <form onSubmit={handleTopUp} className="space-y-4">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Add Funds to Wallet
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Top up via Card or UPI, or receive instant refund credits.
                </p>
              </div>

              <div>
                <label
                  htmlFor="wallet-topup-amount"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Amount ({storeConfig.currencyCode})
                </label>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {['500', '1000', '2500', '5000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTopUpAmount(preset)}
                      className={`h-8 px-3 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                        topUpAmount === preset
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {formatCurrency(
                        Number(preset),
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode,
                        0
                      )}
                    </button>
                  ))}
                </div>
                <input
                  id="wallet-topup-amount"
                  type="number"
                  min={1}
                  max={100000}
                  step="0.01"
                  required
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Top-Up Method
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['Card', 'UPI'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTopUpMethod(m)}
                      className={`h-8 rounded-md text-xs font-semibold transition-colors ${
                        topUpMethod === m
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {topUpError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  {topUpError}
                </div>
              )}
              {topUpSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                  {topUpSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={topUpSubmitting}
                className="w-full h-10 px-4 rounded-lg text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                style={{ backgroundColor: storeConfig.accentColor }}
              >
                <Plus className="w-4 h-4" />
                <span>
                  {topUpSubmitting ? 'Adding Funds...' : 'Add Funds'}
                </span>
              </button>
            </form>
          </section>

          {/* Wallet Ledger */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Wallet Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {loadingWallet
                  ? 'Loading transactions...'
                  : `${walletTxs.length} transaction${walletTxs.length === 1 ? '' : 's'}`}
              </p>
            </div>

            {loadingWallet ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
              </div>
            ) : walletTxs.length === 0 ? (
              <div className="py-10 text-center space-y-2 border-t border-slate-100 dark:border-slate-800">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <Wallet className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No wallet transactions yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Top-ups and instant wallet refunds appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                {walletTxs.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {tx.description}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {new Date(tx.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                        {tx.reference ? ` · ${tx.reference}` : ''}
                      </div>
                    </div>

                    <div
                      className={`text-sm font-bold tabular-nums shrink-0 ${
                        tx.type === 'credit'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {tx.type === 'credit' ? '+' : '-'}
                      {formatCurrency(
                        tx.amount,
                        storeConfig.currencySymbol,
                        storeConfig.currencyCode
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
