import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import type {
  ContactMessage,
  CustomerUser,
  StoreConfig,
} from '../shared/types';

interface ContactPageProps {
  storeConfig: StoreConfig;
  currentUser: CustomerUser | null;
  onBackHome: () => void;
  onNavigateTrackOrder: () => void;
}

export function ContactPage({
  storeConfig,
  currentUser,
  onBackHome,
  onNavigateTrackOrder,
}: ContactPageProps) {
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<ContactMessage | null>(
    null
  );

  useEffect(() => {
    if (currentUser) {
      setFullName((prev) => prev || currentUser.fullName);
      setEmail((prev) => prev || currentUser.email);
    }
  }, [currentUser]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const saved = await api.submitContactMessage({
        fullName: fullName.trim(),
        email: email.trim(),
        subject: subject.trim(),
        orderNumber: orderNumber.trim() || undefined,
        message: message.trim(),
      });
      setSubmittedTicket(saved);
      setSubject('');
      setOrderNumber('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send your message right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
            Contact Us
          </span>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Page Header */}
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          Contact Us
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Have a question about an order, product compatibility, or returns? Send
          a note to the {storeConfig.storeName} team or reach us directly below.
        </p>
      </div>

      {/* 2-Column Support Details & Contact Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Direct Support Channels */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {storeConfig.contactSectionTitle || 'Customer Support'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {storeConfig.contactSectionSubtitle ||
                'Direct channels for order assistance, warranty claims, and general inquiries.'}
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-4 first:pt-0 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {storeConfig.contactEmailLabel || 'Email Support'}
                </div>
                <a
                  href={`mailto:${storeConfig.contactEmail}`}
                  className="font-semibold text-slate-900 dark:text-slate-100 hover:underline underline-offset-4 break-all"
                >
                  {storeConfig.contactEmail}
                </a>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {storeConfig.contactEmailNote ||
                    'Typical reply within 1 business day.'}
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {storeConfig.contactPhoneLabel || 'Phone Line'}
                </div>
                <a
                  href={`tel:${storeConfig.contactPhone.replace(/[^\d+]/g, '')}`}
                  className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums hover:underline underline-offset-4"
                >
                  {storeConfig.contactPhone}
                </a>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {storeConfig.contactPhoneNote ||
                    'Speak directly with an order specialist.'}
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {storeConfig.contactAddressLabel || 'Headquarters & Returns'}
                </div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {storeConfig.supportAddress}
                </div>
              </div>
            </div>

            <div className="py-4 last:pb-0 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {storeConfig.contactHoursLabel || 'Support Hours'}
                </div>
                <div className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {storeConfig.contactHoursValue ||
                    'Mon – Fri · 9:00 AM – 6:00 PM IST'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {storeConfig.contactHoursNote ||
                    'Saturday inquiries answered first thing Monday.'}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              {storeConfig.contactTrackPrompt || 'Checking a shipment status?'}
            </span>
            <button
              type="button"
              onClick={onNavigateTrackOrder}
              className="font-semibold hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              style={{ color: 'var(--store-accent-text)' }}
            >
              Track Order
            </button>
          </div>
        </section>

        {/* Contact Form */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          {submittedTicket ? (
            <div className="py-6 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Message Received
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
                    Thank you, {submittedTicket.fullName}. Your inquiry has been
                    logged under reference{' '}
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {submittedTicket.ticketNumber}
                    </span>{' '}
                    and our team will respond to{' '}
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {submittedTicket.email}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {submittedTicket.subject}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {submittedTicket.ticketNumber}
                  </span>
                </div>
                {submittedTicket.orderNumber && (
                  <div className="text-slate-500 dark:text-slate-400">
                    Order Reference:{' '}
                    <span className="font-mono text-slate-700 dark:text-slate-200">
                      {submittedTicket.orderNumber}
                    </span>
                  </div>
                )}
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-700">
                  {submittedTicket.message}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="h-10 px-5 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-95"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  Send Another Message
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="h-10 px-5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Return to Storefront
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Send a Message
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fill out the form below and we will follow up by email.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-full-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-full-name"
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      minLength={3}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Order status, sizing, or warranty"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-order-number"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Order Number (Optional)
                    </label>
                    <input
                      id="contact-order-number"
                      type="text"
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="KM-1041"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    minLength={10}
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share how our support team can help you..."
                    className="w-full p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-slate-900 dark:focus:border-slate-400 resize-y"
                  />
                </div>

                {error && (
                  <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 px-6 rounded-lg text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: storeConfig.accentColor }}
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
