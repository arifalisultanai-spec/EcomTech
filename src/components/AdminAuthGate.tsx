import { ArrowLeft, KeyRound, Lock, Moon, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, type AdminAuthStatus } from '../lib/api';
import type { ThemeMode } from '../lib/theme';

interface AdminAuthGateProps {
  storeName: string;
  accentColor: string;
  authStatus: AdminAuthStatus;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (token: string) => void;
  onBackToStore: () => void;
}

export function AdminAuthGate({
  storeName,
  accentColor,
  authStatus,
  theme,
  onToggleTheme,
  onAuthenticated,
  onBackToStore,
}: AdminAuthGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authStatus.needsSetup) {
      if (password.length < 8) {
        setError('Admin password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = authStatus.needsSetup
        ? await api.setupAdminPassword(password)
        : await api.loginAdmin(password);
      onAuthenticated(res.token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4 transition-colors">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {storeName} Storefront</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200">
              {authStatus.needsSetup ? (
                <KeyRound className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {authStatus.needsSetup
                ? 'Claim Admin Access'
                : `${storeName} Admin Sign In`}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {authStatus.needsSetup
                ? 'Set an initial administrator password to lock the admin panel and manage catalog, orders, and white-label settings.'
                : authStatus.envPasscodeConfigured
                  ? 'Enter the administrator passcode configured in your environment secrets.'
                  : 'Enter your administrator password to access inventory, orders, and API settings.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                {authStatus.needsSetup ? 'Create Password (min. 8 chars)' : 'Password'}
              </label>
              <input
                id="admin-password"
                required
                type="password"
                autoComplete={
                  authStatus.needsSetup ? 'new-password' : 'current-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
              />
            </div>

            {authStatus.needsSetup && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  required
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
              style={{ backgroundColor: accentColor }}
            >
              {submitting
                ? 'Verifying...'
                : authStatus.needsSetup
                  ? 'Save Password & Enter Admin'
                  : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
