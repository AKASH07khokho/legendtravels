import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CalendarCheck,
  Clock,
  Info,
  Loader2,
  MessageCircle,
  Navigation,
  Route,
} from 'lucide-react';
import LocationInput from '../components/LocationInput';
import RouteMap from '../components/RouteMap';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { buildWhatsAppUrl, formatINR } from '../services/whatsapp';

const QUICK_DESTINATIONS = [
  'Chennai',
  'Pondicherry',
  'Tirupati',
  'Rameswaram',
  'Madurai',
  'Kodaikanal',
  'Ooty',
  'Sabarimala',
  'Bangalore',
  'Kerala',
];

export default function CalculatorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [pickup, setPickup] = useState(searchParams.get('pickup') || 'Cuddalore');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [pickupCoords, setPickupCoords] = useState(null);
  const [destCoords, setDestCoords] = useState(null);
  const [tripType, setTripType] = useState(searchParams.get('trip_type') || 'one_way');
  const [travelDate, setTravelDate] = useState(searchParams.get('travel_date') || '');
  const [returnDate, setReturnDate] = useState(searchParams.get('return_date') || '');
  const [passengers, setPassengers] = useState(Number(searchParams.get('passengers')) || 12);
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || 'mini21');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [manualKm, setManualKm] = useState('');
  const [manualMode, setManualMode] = useState(false);

  useEffect(() => {
    api
      .getCategories()
      .then((res) => {
        const list = res.categories || [];
        setCategories(list);
        const paramId = searchParams.get('category_id');
        if (paramId && list.some((c) => c.id === paramId)) {
          setCategoryId(paramId);
        } else if (!list.some((c) => c.id === categoryId) && list[0]) {
          setCategoryId(list[0].id);
        }
      })
      .catch(() => setCategories([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset calculated distance whenever route endpoints change
  const handlePickupChange = (val) => {
    setPickup(val);
    setPickupCoords(null);
    setResult(null);
    setError('');
    setManualMode(false);
  };

  const handleDestChange = (val) => {
    setDestination(val);
    setDestCoords(null);
    setResult(null);
    setError('');
    setManualMode(false);
  };

  const selectedCategory = categories.find((c) => c.id === categoryId) || null;
  const activeFare =
    result && (tripType === 'round_trip' ? result.round_trip_fare : result.one_way_fare);

  const capacityExceeded =
    selectedCategory && Number(passengers) > Number(selectedCategory.seating_capacity);

  const runLiveCalculation = async (e) => {
    e?.preventDefault();
    if (!pickup.trim() || !destination.trim()) {
      setError('Please enter both starting location and destination.');
      return;
    }
    if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError('Starting location and destination must be different.');
      return;
    }
    setError('');
    setManualMode(false);
    setLoading(true);
    try {
      const res = await api.calculateDistance({
        pickup: pickup.trim(),
        destination: destination.trim(),
        trip_type: tripType,
        category_id: categoryId,
        pickup_coords: pickupCoords,
        dest_coords: destCoords,
      });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(
        err.message ||
          'Live routing failed. Enter a manual distance (labelled unverified) or submit an enquiry without a quote.'
      );
    } finally {
      setLoading(false);
    }
  };

  const runManualEstimate = async () => {
    const val = Number(manualKm);
    if (!val || val <= 0) {
      setError('Enter a valid positive distance in kilometres.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.estimateManualDistance({
        manual_distance_km: val,
        category_id: categoryId,
        trip_type: tripType,
      });
      setResult({
        ...res,
        route: null,
      });
      setManualMode(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const proceedToBooking = (withoutQuote = false) => {
    const params = new URLSearchParams({
      pickup,
      destination,
      trip_type: tripType,
      category_id: categoryId,
      passengers: String(passengers),
      ...(travelDate ? { travel_date: travelDate } : {}),
      ...(returnDate ? { return_date: returnDate } : {}),
    });

    if (!withoutQuote && activeFare) {
      params.set('one_way_distance_km', String(activeFare.outbound_km));
      if (activeFare.return_km > 0) params.set('return_km', String(activeFare.return_km));
      params.set('distance_source', activeFare.distance_source || 'manual_unverified');
      params.set('is_distance_verified', String(Boolean(activeFare.is_distance_verified)));
      if (result?.route?.duration_text) params.set('duration_text', result.route.duration_text);
      if (manualMode) params.set('manual_distance_km', String(activeFare.outbound_km));
    }
    navigate(`/book?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center max-w-3xl mx-auto mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-gold-600">
          <Route className="w-4 h-4" /> {t('calcTitle')}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          Road Distance &amp; Server-Calculated Fare
        </h1>
        <p className="text-navy-700 text-sm sm:text-base mt-2">
          Distances reset automatically when pickup or destination changes. Rates are recalculated strictly on the server using active fleet records.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-lg border border-cream-200 space-y-4">
          <form onSubmit={runLiveCalculation} className="space-y-4">
            <LocationInput
              label={t('pickup')}
              value={pickup}
              onChange={handlePickupChange}
              onSelectCoords={setPickupCoords}
              placeholder="e.g., Cuddalore"
              required
            />

            <LocationInput
              label={t('destination')}
              value={destination}
              onChange={handleDestChange}
              onSelectCoords={setDestCoords}
              placeholder="e.g., Sabarimala"
              required
            />

            <div className="flex flex-wrap gap-1.5">
              {QUICK_DESTINATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDestChange(d)}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                    destination === d
                      ? 'bg-navy-900 text-gold-400'
                      : 'bg-cream-100 hover:bg-gold-100 text-navy-900'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div>
              <span className="block text-sm font-bold text-navy-900 mb-1.5">Trip Type</span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-cream-100">
                {[
                  { value: 'one_way', label: t('oneWay') },
                  { value: 'round_trip', label: t('roundTrip') },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTripType(opt.value)}
                    className={`py-2.5 rounded-lg text-sm font-extrabold transition ${
                      tripType === opt.value
                        ? 'bg-navy-900 text-gold-400 shadow'
                        : 'text-navy-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="calc-start" className="block text-xs font-bold text-navy-900 mb-1">
                  Travel Date
                </label>
                <input
                  id="calc-start"
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
                />
              </div>
              <div>
                <label htmlFor="calc-ret" className="block text-xs font-bold text-navy-900 mb-1">
                  Return Date (optional)
                </label>
                <input
                  id="calc-ret"
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="calc-pax" className="block text-xs font-bold text-navy-900 mb-1">
                  Passengers
                </label>
                <input
                  id="calc-pax"
                  type="number"
                  min={1}
                  max={100}
                  value={passengers}
                  onChange={(e) => setPassengers(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
                />
              </div>
              <div>
                <label htmlFor="calc-cat" className="block text-xs font-bold text-navy-900 mb-1">
                  Vehicle Category (Stable ID)
                </label>
                <select
                  id="calc-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ta' ? c.name_ta : c.name_en} ({c.id}) — ₹{c.rate_per_km}/km
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {capacityExceeded && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
                {passengers} passengers exceeds the {selectedCategory.seating_capacity}-seat capacity of{' '}
                <strong>{selectedCategory.name_en}</strong>. Please choose a larger vehicle or reduce passengers.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gold-400 hover:bg-gold-300 disabled:opacity-60 text-navy-950 font-extrabold text-sm shadow-lg transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
              Calculate Live Road Distance
            </button>
          </form>

          {/* Fallback manual unverified distance OR enquiry without quote */}
          <div className="pt-4 border-t border-cream-200 space-y-2.5">
            <label htmlFor="manual-km" className="block text-xs font-bold text-navy-900">
              Routing unavailable? Enter manual one-way km (unverified):
            </label>
            <div className="flex gap-2">
              <input
                id="manual-km"
                type="number"
                min={1}
                placeholder="e.g., 350"
                value={manualKm}
                onChange={(e) => setManualKm(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
              />
              <button
                type="button"
                onClick={runManualEstimate}
                className="px-4 py-2 rounded-xl bg-navy-900 text-gold-400 text-xs font-extrabold"
              >
                Estimate
              </button>
            </div>
            <button
              type="button"
              onClick={() => proceedToBooking(true)}
              className="w-full py-2 rounded-xl border border-navy-900/20 text-navy-900 hover:bg-cream-100 text-xs font-bold"
            >
              Submit Enquiry Without a Quote <ArrowRight className="w-3.5 h-3.5 inline" />
            </button>
          </div>

          {error && (
            <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-6">
          <RouteMap route={result?.route} />

          {result && activeFare && (
            <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-lg border-2 border-gold-400/60 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold ${
                      activeFare.is_distance_verified
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {activeFare.is_distance_verified
                      ? `Verified Road Route (${activeFare.distance_source})`
                      : 'UNVERIFIED MANUAL DISTANCE ESTIMATE'}
                  </span>
                  <h2 className="font-display text-2xl font-bold text-navy-900 mt-2">
                    {pickup || 'Origin'} → {destination || 'Destination'}
                  </h2>
                  <p className="text-xs text-navy-700">
                    Vehicle: <strong>{selectedCategory?.name_en || categoryId}</strong> (ID: {categoryId})
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase text-navy-700">
                    Estimated {tripType === 'round_trip' ? 'Round Trip' : 'One Way'} Fare
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-navy-900">
                    {formatINR(activeFare.estimated_fare)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-cream-50 border border-cream-200">
                  <div className="text-[11px] text-navy-700 flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5" /> Outbound
                  </div>
                  <div className="text-lg font-extrabold">{activeFare.outbound_km} KM</div>
                </div>
                <div className="p-3 rounded-xl bg-cream-50 border border-cream-200">
                  <div className="text-[11px] text-navy-700">Total Charged</div>
                  <div className="text-lg font-extrabold">{activeFare.total_distance_km} KM</div>
                </div>
                <div className="p-3 rounded-xl bg-cream-50 border border-cream-200">
                  <div className="text-[11px] text-navy-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Duration
                  </div>
                  <div className="text-lg font-extrabold">{result.route?.duration_text || 'N/A'}</div>
                </div>
                <div className="p-3 rounded-xl bg-cream-50 border border-cream-200">
                  <div className="text-[11px] text-navy-700">Rate / KM</div>
                  <div className="text-lg font-extrabold">₹{activeFare.rate_per_km}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-cream-100 text-xs text-navy-900 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-gold-600" />
                <div>
                  <div><strong>Return leg:</strong> {activeFare.return_leg_disclosure}</div>
                  <div className="mt-1">{activeFare.toll_parking_note}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={capacityExceeded}
                  onClick={() => proceedToBooking(false)}
                  className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-gold-400 font-extrabold text-sm shadow-lg"
                >
                  <CalendarCheck className="w-4 h-4" />
                  Continue to Enquiry Form
                </button>
                <a
                  href={buildWhatsAppUrl({
                    pickup,
                    destination,
                    travelDate,
                    passengers: String(passengers),
                    vehicleType: `${selectedCategory?.name_en || categoryId} (${categoryId})`,
                    distance: `${activeFare.total_distance_km} KM (${activeFare.is_distance_verified ? 'road' : 'manual unverified'})`,
                    estimatedFare: formatINR(activeFare.estimated_fare),
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  Open WhatsApp Draft
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
