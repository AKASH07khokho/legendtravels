import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { api } from '../services/api';
import { BUSINESS_PHONE, buildWhatsAppUrl } from '../services/whatsapp';

export default function ContactSection({ compact = false }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Trip Enquiry',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitContact(form);
      setSuccess(res.message || 'Message sent successfully!');
      setForm({ name: '', phone: '', email: '', subject: 'Trip Enquiry', message: '' });
    } catch (err) {
      setError(
        err.message ||
          'Unable to send online right now. Please call or WhatsApp 6380997002 directly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className={`${compact ? 'py-16' : 'py-12'} max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`}
    >
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
          Get In Touch
        </span>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          Contact LEGEND TRAVELS
        </h2>
        <p className="text-slate-600 text-sm sm:text-base mt-2">
          Available 24/7 for trip enquiries, wedding transport, temple pilgrimages, and custom tour quotations from Cuddalore.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Info + Map */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-navy-950 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-gold-400/30 space-y-5">
            <h3 className="font-display text-2xl font-bold text-gold-400">
              Direct Enquiry Details
            </h3>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-400/15 border border-gold-400/30 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-gold-400" />
                </div>
                <div>
                  <div className="font-bold text-white">Location</div>
                  <div className="text-slate-300">Cuddalore, Tamil Nadu, India</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-400/15 border border-gold-400/30 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5 text-gold-400" />
                </div>
                <div>
                  <div className="font-bold text-white">Call / WhatsApp</div>
                  <a
                    href={`tel:${BUSINESS_PHONE}`}
                    className="text-gold-300 font-bold text-base hover:underline"
                  >
                    +91 {BUSINESS_PHONE}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-400/15 border border-gold-400/30 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-gold-400" />
                </div>
                <div>
                  <div className="font-bold text-white">Service Hours</div>
                  <div className="text-slate-300">Open 24 Hours • 7 Days a Week</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <a
                href={`tel:${BUSINESS_PHONE}`}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm transition"
              >
                <Phone className="w-4 h-4" /> Call Now
              </a>
              <a
                href={buildWhatsAppUrl({ pickup: 'Cuddalore' })}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>

          <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-md bg-white h-60">
            <iframe
              title="LEGEND TRAVELS Cuddalore Location"
              src="https://www.google.com/maps?q=Cuddalore,Tamil+Nadu,India&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 space-y-5"
        >
          <div>
            <h3 className="font-display text-2xl font-bold text-navy-900">
              Send Us a Message
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Have a custom itinerary or multi-day tour requirement? We&apos;ll reply fast with a clear quotation.
            </p>
          </div>

          {success && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1.5">
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full name"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1.5">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="10-digit mobile number"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1.5">
                Email (optional)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1.5">
                Subject
              </label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-gold-500 focus:outline-none"
              >
                <option value="Trip Enquiry">Trip Enquiry</option>
                <option value="Pilgrimage Tour">Pilgrimage Tour (Sabarimala / Tirupati)</option>
                <option value="Wedding Transport">Wedding Transport</option>
                <option value="Corporate / College Tour">Corporate / College Tour</option>
                <option value="General Enquiry">General Enquiry</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-navy-900 mb-1.5">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us your pickup point, destination, travel date, and number of passengers..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-gold-400 font-bold text-sm shadow-lg transition"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Send Enquiry Message
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
