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
import { BUSINESS_PHONE, buildWhatsAppUrl, formatINR } from '../services/whatsapp';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const { customer } = useAuth();

  const [tab, setTab] = useState('book');
  const [vehicles, setVehicles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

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
    vehicle_id: searchParams.get('vehicle_id') || '',
    vehicle_type: searchParams.get('vehicle_type') || '17 Seater Tempo Traveller',
    trip_type: searchParams.get('trip_type') || 'round_trip',
    one_way_distance_km: searchParams.get('one_way_distance_km') || '',
    duration_text: searchParams.get('duration_text') || '',
    estimated_fare: searchParams.get('estimated_fare') || '',
    requirements: '',
  });

  // Track booking state
  const [trackRef, setTrackRef] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    api.getVehicles().then((res) => setVehicles(res.vehicles || [])).catch(() => {});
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

  const handleChange = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const handleVehicleSelect = (id) => {
    const found = vehicles.find((v) => String(v.id) === String(id));
    setForm((prev) => ({
      ...prev,
      vehicle_id: id,
      vehicle_type: found ? found.vehicle_type : prev.vehicle_type,
    }));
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
        },
        Boolean(customer)
      );
      setConfirmation(res.booking);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Unable to submit booking enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackRef.trim()) return;
    setTrackError('');
    setTrackResult(null);
    setTracking(true);
    try {
      const res = await api.trackBooking(trackRef.trim());
      setTrackResult(res.booking);
    } catch (err) {
      setTrackError(err.message || 'Booking not found.');
    } finally {
      setTracking(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-gold-400/40 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            Enquiry Submitted!
          </h1>
          <p className="text-sm text-slate-600">
            Thank you, <strong>{confirmation.customer_name}</strong>. Your booking request has been saved and our Cuddalore dispatch team has been notified.
          </p>

          <div className="p-4 rounded-2xl bg-navy-900 text-white">
            <div className="text-xs uppercase tracking-widest text-gold-300">Booking Reference Number</div>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-wider text-gold-400 mt-1">
              {confirmation.booking_reference}
            </div>
          </div>

          <div className="text-left bg-slate-50 rounded-2xl p-5 border border-slate-200 text-sm space-y-2">
            <div className="flex justify-between"><span className="text-slate-500">Route</span><span className="font-bold text-navy-900">{confirmation.pickup_location} → {confirmation.destination}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Vehicle</span><span className="font-semibold text-navy-900">{confirmation.vehicle_type}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Travel Date</span><span className="font-semibold text-navy-900">{confirmation.travel_date}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Trip Type</span><span className="font-semibold text-navy-900 capitalize">{confirmation.trip_type.replace('_', ' ')}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Distance</span><span className="font-semibold text-navy-900">{confirmation.distance_km ? `${confirmation.distance_km} KM` : 'To be confirmed'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Estimated Fare</span><span className="font-bold text-navy-900">{confirmation.estimated_fare ? formatINR(confirmation.estimated_fare) : 'Manual Quote'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase">{confirmation.booking_status}</span></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <a
              href={buildWhatsAppUrl({
                pickup: confirmation.pickup_location,
                destination: confirmation.destination,
                travelDate: confirmation.travel_date,
                passengers: String(confirmation.passengers),
                vehicleType: confirmation.vehicle_type,
                distance: confirmation.distance_km ? `${confirmation.distance_km} KM` : 'Pending quote',
                estimatedFare: confirmation.estimated_fare ? formatINR(confirmation.estimated_fare) : 'Pending quote',
                bookingReference: confirmation.booking_reference,
              })}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition"
            >
              <MessageCircle className="w-4 h-4" /> Send on WhatsApp
            </a>
            <a
              href={`tel:${BUSINESS_PHONE}`}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm transition"
            >
              <Phone className="w-4 h-4" /> Call {BUSINESS_PHONE}
            </a>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="text-xs font-semibold text-navy-800 underline"
            >
              Make another booking enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600">
          Online Reservation
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          Book Your Tourist Vehicle
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex justify-center gap-2 mb-8">
        <button
          type="button"
          onClick={() => setTab('book')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${
            tab === 'book'
              ? 'bg-navy-900 text-gold-400 shadow'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          New Booking Enquiry
        </button>
        <button
          type="button"
          onClick={() => setTab('track')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${
            tab === 'track'
              ? 'bg-navy-900 text-gold-400 shadow'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          Track Booking Status
        </button>
      </div>

      {tab === 'track' ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200 space-y-6">
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value.toUpperCase())}
              placeholder="Enter Booking Reference (e.g., LT-20261229-ABCD)"
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={tracking}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm transition"
            >
              {tracking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Track Status
            </button>
          </form>

          {trackError && (
            <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
              {trackError}
            </div>
          )}

          {trackResult && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy-900 text-base">{trackResult.booking_reference}</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_BADGE[trackResult.booking_status] || 'bg-slate-200'}`}>
                  {trackResult.booking_status}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-700">
                <div><strong>Route:</strong> {trackResult.pickup_location} → {trackResult.destination}</div>
                <div><strong>Vehicle:</strong> {trackResult.vehicle_type}</div>
                <div><strong>Date:</strong> {trackResult.travel_date}</div>
                <div><strong>Passengers:</strong> {trackResult.passengers}</div>
                <div><strong>Distance:</strong> {trackResult.distance_km ? `${trackResult.distance_km} KM` : 'Pending'}</div>
                <div><strong>Estimated Fare:</strong> {trackResult.estimated_fare ? formatINR(trackResult.estimated_fare) : 'Manual Quote'}</div>
                {trackResult.final_fare != null && (
                  <div className="sm:col-span-2 text-emerald-700 font-bold">
                    Confirmed Final Quotation: {formatINR(trackResult.final_fare)}
                  </div>
                )}
                {trackResult.admin_notes && (
                  <div className="sm:col-span-2 text-xs bg-white p-3 rounded-lg border border-slate-200">
                    <strong>Note from LEGEND TRAVELS:</strong> {trackResult.admin_notes}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200 space-y-6"
        >
          {form.estimated_fare && (
            <div className="p-4 rounded-2xl bg-gold-50 border border-gold-400/50 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <div className="font-bold text-navy-900">Calculated Estimate Attached</div>
                <div className="text-xs text-slate-600">
                  {form.pickup_location} → {form.destination} • {form.one_way_distance_km} KM one-way ({form.trip_type.replace('_', ' ')})
                </div>
              </div>
              <div className="text-xl font-extrabold text-navy-900">
                {formatINR(form.estimated_fare)}
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Customer Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) => handleChange('customer_name', e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={form.customer_phone}
                onChange={(e) => handleChange('customer_phone', e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">Email</label>
              <input
                type="email"
                value={form.customer_email}
                onChange={(e) => handleChange('customer_email', e.target.value)}
                placeholder="you@example.com (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Number of Passengers <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={200}
                required
                value={form.passengers}
                onChange={(e) => handleChange('passengers', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Pickup Location <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.pickup_location}
                onChange={(e) => handleChange('pickup_location', e.target.value)}
                placeholder="e.g., Cuddalore"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Destination <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.destination}
                onChange={(e) => handleChange('destination', e.target.value)}
                placeholder="e.g., Sabarimala, Tirupati"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Journey Start Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={form.travel_date}
                onChange={(e) => handleChange('travel_date', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Journey End Date
              </label>
              <input
                type="date"
                value={form.return_date}
                onChange={(e) => handleChange('return_date', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">Pickup Time</label>
              <input
                type="time"
                value={form.pickup_time}
                onChange={(e) => handleChange('pickup_time', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1">Trip Type</label>
              <select
                value={form.trip_type}
                onChange={(e) => handleChange('trip_type', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-gold-500 focus:outline-none"
              >
                <option value="one_way">One Way</option>
                <option value="round_trip">Round Trip</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Select Vehicle
              </label>
              <select
                value={form.vehicle_id}
                onChange={(e) => handleVehicleSelect(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-gold-500 focus:outline-none"
              >
                <option value="">Choose a vehicle from fleet</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vehicle_name} ({v.seating_capacity} Seats, {v.ac_type}) — ₹{v.rate_per_km}/km
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-navy-900 mb-1">
                Additional Requirements
              </label>
              <textarea
                rows={3}
                value={form.requirements}
                onChange={(e) => handleChange('requirements', e.target.value)}
                placeholder="Multiple pickup points, luggage carrier, night travel notes, etc."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-gold-400 font-bold text-sm shadow-lg transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting Enquiry...
                </>
              ) : (
                <>
                  <CalendarCheck className="w-4 h-4" /> Submit Booking Enquiry
                </>
              )}
            </button>
            <Link
              to="/calculator"
              className="px-6 py-3.5 rounded-xl border border-slate-300 text-navy-900 hover:bg-slate-50 font-semibold text-sm text-center transition"
            >
              Calculate Distance First
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
