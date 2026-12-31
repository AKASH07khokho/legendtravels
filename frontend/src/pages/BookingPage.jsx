import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS_PHONE, buildWhatsAppUrl, formatINR } from '../services/whatsapp';

const STATUS_BADGE = {
  Pending: 'bg-amber-100 text-amber-900',
  Confirmed: 'bg-emerald-100 text-emerald-900',
  Declined: 'bg-red-100 text-red-900',
  Cancelled: 'bg-slate-200 text-slate-800',
};

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `lt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const { customer } = useAuth();
  const { lang, t } = useLanguage();

  const [tab, setTab] = useState(searchParams.get('tab') === 'track' ? 'track' : 'book');
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey());

  const [form, setForm] = useState({
    customer_name: customer?.name || '',
    customer_phone: customer?.phone || '',
    customer_email: customer?.email || '',
    pickup_location: searchParams.get('pickup') || 'Cuddalore',
    destination: searchParams.get('destination') || '',
    travel_date: searchParams.get('travel_date') || '',
    return_date: searchParams.get('return_date') || '',
    pickup_time: '06:00',
    passengers: Number(searchParams.get('passengers')) || 12,
    category_id: searchParams.get('category_id') || 'mini21',
    trip_type: searchParams.get('trip_type') || 'round_trip',
    one_way_distance_km: searchParams.get('one_way_distance_km') || '',
    return_km: searchParams.get('return_km') || '',
    manual_distance_km: searchParams.get('manual_distance_km') || '',
    distance_source: searchParams.get('distance_source') || 'none',
    is_distance_verified: searchParams.get('is_distance_verified') === 'true',
    duration_text: searchParams.get('duration_text') || '',
    requirements: '',
  });

  const [trackRef, setTrackRef] = useState(searchParams.get('ref') || '');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    api
      .getCategories()
      .then((res) => {
        const list = res.categories || [];
        setCategories(list);
        const paramId = searchParams.get('category_id');
        if (paramId && list.some((c) => c.id === paramId)) {
          setForm((prev) => ({ ...prev, category_id: paramId }));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (customer) {
      setForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || customer.name || '',
        customer_phone: prev.customer_phone || customer.phone || '',
        customer_email: prev.customer_email || customer.email || '',
      }));
    }
  }, [customer]);

  useEffect(() => {
    if (tab === 'track' && searchParams.get('ref')) {
      runTrack(searchParams.get('ref'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCategory = categories.find((c) => c.id === form.category_id);

  const handleChange = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createBooking(
        {
          ...form,
          passengers: Number(form.passengers),
          one_way_distance_km: form.one_way_distance_km ? Number(form.one_way_distance_km) : null,
          return_km: form.return_km ? Number(form.return_km) : null,
          manual_distance_km: form.manual_distance_km ? Number(form.manual_distance_km) : null,
        },
        Boolean(customer),
        idempotencyKey
      );
      setConfirmation(res.booking);
      setIdempotencyKey(makeIdempotencyKey());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Unable to submit booking enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const runTrack = async (refVal) => {
    if (!refVal || !refVal.trim()) return;
    setTrackError('');
    setTrackResult(null);
    setTracking(true);
    try {
      const res = await api.trackBooking(refVal.trim());
      setTrackResult(res.booking);
    } catch (err) {
      setTrackError(err.message || 'Booking not found.');
    } finally {
      setTracking(false);
    }
  };

  const handleTrack = (e) => {
    e.preventDefault();
    runTrack(trackRef);
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl p-7 shadow-xl border-2 border-gold-400 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            Enquiry Recorded (Pending)
          </h1>
          <p className="text-sm text-navy-700">
            Submission is separate from confirmation. Our operator will check physical vehicle availability and confirm your booking.
          </p>

          <div className="p-4 rounded-2xl bg-navy-900 text-cream-50">
            <div className="text-xs uppercase tracking-widest text-gold-300">Opaque Tracking Reference</div>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-wider text-gold-400 mt-1">
              {confirmation.booking_reference}
            </div>
          </div>

          <div className="text-left bg-cream-50 rounded-2xl p-5 border border-cream-200 text-sm space-y-2">
            <div className="flex justify-between gap-2"><span>Route</span><span className="font-bold">{confirmation.pickup_location} → {confirmation.destination}</span></div>
            <div className="flex justify-between gap-2"><span>Category ID</span><span className="font-bold">{confirmation.category_id} ({confirmation.vehicle_type})</span></div>
            <div className="flex justify-between gap-2"><span>Travel Date</span><span className="font-semibold">{confirmation.travel_date}</span></div>
            <div className="flex justify-between gap-2"><span>Passengers</span><span className="font-semibold">{confirmation.passengers}</span></div>
            <div className="flex justify-between gap-2">
              <span>Distance Source</span>
              <span className="font-semibold">
                {confirmation.distance_km
                  ? `${confirmation.distance_km} KM (${confirmation.is_distance_verified ? 'Verified' : 'Unverified Manual'})`
                  : 'No quote yet'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Estimate Snapshot</span>
              <span className="font-extrabold">
                {confirmation.estimated_fare != null ? formatINR(confirmation.estimated_fare) : 'Pending Operator Quote'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Status</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${STATUS_BADGE[confirmation.booking_status] || ''}`}>
                {confirmation.booking_status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={buildWhatsAppUrl({
                pickup: confirmation.pickup_location,
                destination: confirmation.destination,
                travelDate: confirmation.travel_date,
                passengers: String(confirmation.passengers),
                vehicleType: `${confirmation.vehicle_type} (${confirmation.category_id})`,
                distance: confirmation.distance_km ? `${confirmation.distance_km} KM` : 'Quote requested',
                estimatedFare: confirmation.estimated_fare != null ? formatINR(confirmation.estimated_fare) : 'Pending quote',
                bookingReference: confirmation.booking_reference,
              })}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm"
            >
              <MessageCircle className="w-4 h-4" /> Open WhatsApp Draft
            </a>
            <a
              href={`tel:${BUSINESS_PHONE}`}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-extrabold text-sm"
            >
              <Phone className="w-4 h-4" /> Call {BUSINESS_PHONE}
            </a>
          </div>
          <button type="button" onClick={() => setConfirmation(null)} className="text-xs font-bold underline">
            Submit another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900">
          {tab === 'track' ? t('trackTitle') : 'Submit Vehicle Enquiry'}
        </h1>
      </div>

      <div className="flex justify-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => setTab('book')}
          className={`px-5 py-2.5 rounded-xl text-sm font-extrabold transition ${
            tab === 'book' ? 'bg-navy-900 text-gold-400' : 'bg-white text-navy-700 border border-cream-200'
          }`}
        >
          New Enquiry
        </button>
        <button
          type="button"
          onClick={() => setTab('track')}
          className={`px-5 py-2.5 rounded-xl text-sm font-extrabold transition ${
            tab === 'track' ? 'bg-navy-900 text-gold-400' : 'bg-white text-navy-700 border border-cream-200'
          }`}
        >
          Track Status
        </button>
      </div>

      {tab === 'track' ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-cream-200 space-y-5">
          <p className="text-xs text-navy-700">{t('statusNote')}</p>
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value.toUpperCase())}
              placeholder="Enter opaque reference (e.g., LT-A1B2C3D4E5)"
              aria-label="Tracking reference"
              className="flex-1 px-4 py-3 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
            />
            <button
              type="submit"
              disabled={tracking}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-gold-400 font-extrabold text-sm"
            >
              {tracking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Check Status
            </button>
          </form>

          {trackError && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
              {trackError}
            </div>
          )}

          {trackResult && (
            <div className="p-5 rounded-2xl bg-cream-50 border border-cream-200 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-navy-900">{trackResult.booking_reference}</span>
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${STATUS_BADGE[trackResult.booking_status] || ''}`}>
                  {trackResult.booking_status}
                </span>
              </div>
              <div><strong>Route:</strong> {trackResult.pickup_location} → {trackResult.destination}</div>
              <div><strong>Vehicle:</strong> {trackResult.vehicle_type} ({trackResult.category_id})</div>
              <div><strong>Dates:</strong> {trackResult.travel_date}{trackResult.return_date ? ` to ${trackResult.return_date}` : ''}</div>
              {trackResult.cancellation_requested && (
                <div className="text-xs font-bold text-amber-800">Cancellation request pending operator review.</div>
              )}
              <div className="text-xs text-navy-700 pt-1">{trackResult.updated_status_note}</div>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-cream-200 space-y-5">
          {error && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bk-name" className="block text-sm font-bold text-navy-900 mb-1">
                Customer Name *
              </label>
              <input id="bk-name" required value={form.customer_name} onChange={(e) => handleChange('customer_name', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-phone" className="block text-sm font-bold text-navy-900 mb-1">
                Indian Mobile Number *
              </label>
              <input id="bk-phone" type="tel" required placeholder="10-digit (starts with 6–9)" value={form.customer_phone} onChange={(e) => handleChange('customer_phone', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-email" className="block text-sm font-bold text-navy-900 mb-1">
                Email (optional)
              </label>
              <input id="bk-email" type="email" value={form.customer_email} onChange={(e) => handleChange('customer_email', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-cat" className="block text-sm font-bold text-navy-900 mb-1">
                Vehicle Category *
              </label>
              <select id="bk-cat" value={form.category_id} onChange={(e) => handleChange('category_id', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ta' ? c.name_ta : c.name_en} ({c.id}) — max {c.seating_capacity} seats — ₹{c.rate_per_km}/km
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-pickup" className="block text-sm font-bold text-navy-900 mb-1">
                Pickup Location *
              </label>
              <input id="bk-pickup" required value={form.pickup_location} onChange={(e) => handleChange('pickup_location', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-dest" className="block text-sm font-bold text-navy-900 mb-1">
                Destination *
              </label>
              <input id="bk-dest" required value={form.destination} onChange={(e) => handleChange('destination', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-start" className="block text-sm font-bold text-navy-900 mb-1">
                Travel Date (IST) *
              </label>
              <input id="bk-start" type="date" required value={form.travel_date} onChange={(e) => handleChange('travel_date', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-ret" className="block text-sm font-bold text-navy-900 mb-1">
                Return Date (optional)
              </label>
              <input id="bk-ret" type="date" value={form.return_date} onChange={(e) => handleChange('return_date', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-pax" className="block text-sm font-bold text-navy-900 mb-1">
                Passengers {selectedCategory ? `(max ${selectedCategory.seating_capacity})` : ''} *
              </label>
              <input id="bk-pax" type="number" min={1} max={100} required value={form.passengers} onChange={(e) => handleChange('passengers', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
            <div>
              <label htmlFor="bk-trip" className="block text-sm font-bold text-navy-900 mb-1">
                Trip Type
              </label>
              <select id="bk-trip" value={form.trip_type} onChange={(e) => handleChange('trip_type', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50">
                <option value="one_way">{t('oneWay')}</option>
                <option value="round_trip">{t('roundTrip')}</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="bk-req" className="block text-sm font-bold text-navy-900 mb-1">
                Additional Requirements
              </label>
              <textarea id="bk-req" rows={3} value={form.requirements} onChange={(e) => handleChange('requirements', e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50" />
            </div>
          </div>

          <p className="text-xs text-navy-700">{t('estimateNote')}</p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-gold-400 font-extrabold text-sm shadow-lg"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarCheck className="w-4 h-4" />}
              Submit Enquiry (Pending)
            </button>
            <Link
              to={`/calculator?category_id=${encodeURIComponent(form.category_id)}`}
              className="px-6 py-3.5 rounded-xl border border-navy-900/20 text-navy-900 font-bold text-sm text-center"
            >
              Estimate Fare First
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
