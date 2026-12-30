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

  const [vehicles, setVehicles] = useState([]);
  const [pickup, setPickup] = useState(searchParams.get('pickup') || 'Cuddalore');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [pickupCoords, setPickupCoords] = useState(null);
  const [destCoords, setDestCoords] = useState(null);
  const [tripType, setTripType] = useState('one_way');
  const [travelDate, setTravelDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [passengers, setPassengers] = useState(12);
  const [vehicleId, setVehicleId] = useState(searchParams.get('vehicle_id') || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.getVehicles().then((res) => setVehicles(res.vehicles || [])).catch(() => {});
  }, []);

  // Auto-calculate when navigated from a destination chip or hero quick calc
  useEffect(() => {
    const paramPickup = searchParams.get('pickup');
    const paramDest = searchParams.get('destination');
    if (paramPickup && paramDest) {
      runCalculation(paramPickup, paramDest, tripType, searchParams.get('vehicle_id') || vehicleId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runCalculation(pVal, dVal, tType, vId, pC = pickupCoords, dC = destCoords) {
    setError('');
    setLoading(true);
    try {
      const res = await api.calculateDistance({
        pickup: pVal,
        destination: dVal,
        trip_type: tType,
        vehicle_id: vId || null,
        pickup_coords: pC,
        dest_coords: dC,
      });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(
        err.message ||
          'Unable to calculate road distance right now. Please submit a manual enquiry.'
      );
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!pickup.trim() || !destination.trim()) {
      setError('Please enter both Pickup Location and Destination.');
      return;
    }
    runCalculation(pickup, destination, tripType, vehicleId, pickupCoords, destCoords);
  };

  const activeFare =
    result && (tripType === 'round_trip' ? result.round_trip_fare : result.one_way_fare);

  const selectedVehicle = vehicles.find((v) => String(v.id) === String(vehicleId));

  const proceedToBooking = () => {
    const qs = new URLSearchParams({
      pickup,
      destination,
      trip_type: tripType,
      ...(travelDate ? { travel_date: travelDate } : {}),
      ...(returnDate ? { return_date: returnDate } : {}),
      ...(passengers ? { passengers: String(passengers) } : {}),
      ...(selectedVehicle
        ? { vehicle_id: String(selectedVehicle.id), vehicle_type: selectedVehicle.vehicle_type }
        : {}),
      ...(result?.route?.distance_km ? { one_way_distance_km: String(result.route.distance_km) } : {}),
      ...(result?.route?.duration_text ? { duration_text: result.route.duration_text } : {}),
      ...(activeFare?.estimated_fare ? { estimated_fare: String(activeFare.estimated_fare) } : {}),
    }).toString();
    navigate(`/book?${qs}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold-600">
          <Route className="w-4 h-4" /> Automatic Distance &amp; Fare Calculator
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          Calculate Your Exact Road Distance &amp; Fare
        </h1>
        <p className="text-slate-600 text-sm sm:text-base mt-2">
          Powered by live road-routing APIs — displays the real driving route, travel time, and transparent ₹16/km estimated fare breakdown.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 shadow-lg border border-slate-200 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <LocationInput
              label="Pickup Location"
              value={pickup}
              onChange={setPickup}
              onSelectCoords={setPickupCoords}
              placeholder="Enter pickup city or address (e.g., Cuddalore)"
              required
            />

            <LocationInput
              label="Destination"
              value={destination}
              onChange={setDestination}
              onSelectCoords={setDestCoords}
              placeholder="Enter destination (e.g., Sabarimala)"
              required
            />

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">
                Quick Popular Destinations:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_DESTINATIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDestination(d);
                      setDestCoords(null);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                      destination === d
                        ? 'bg-navy-900 text-gold-400'
                        : 'bg-slate-100 hover:bg-gold-100 text-navy-900'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                Trip Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                {[
                  { value: 'one_way', label: 'One Way' },
                  { value: 'round_trip', label: 'Round Trip' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTripType(opt.value)}
                    className={`py-2.5 rounded-lg text-sm font-bold transition ${
                      tripType === opt.value
                        ? 'bg-navy-900 text-gold-400 shadow'
                        : 'text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Travel Date
                </label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Return Date (optional)
                </label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Number of Passengers
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={passengers}
                  onChange={(e) => setPassengers(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Vehicle Type
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-gold-500 focus:outline-none"
                >
                  <option value="">Default Rate (₹16/km)</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.vehicle_type} — ₹{v.rate_per_km}/km
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gold-400 hover:bg-gold-300 disabled:opacity-60 text-navy-950 font-bold text-sm shadow-lg transition"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Calculating Live Route...
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4" /> Calculate Distance &amp; Fare
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 space-y-3">
              <div className="flex items-start gap-2.5 text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <div className="font-bold">Route Calculation Failed</div>
                  <p className="text-xs mt-1">{error}</p>
                </div>
              </div>
              <Link
                to={`/book?pickup=${encodeURIComponent(pickup)}&destination=${encodeURIComponent(destination)}&trip_type=${tripType}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900 bg-white px-3.5 py-2 rounded-lg border border-red-200 hover:bg-red-100 transition"
              >
                Submit Manual Booking Enquiry <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Map & Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          <RouteMap route={result?.route} />

          {result && activeFare && (
            <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-lg border border-gold-400/40 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gold-100 text-navy-900 text-xs font-bold">
                    ESTIMATE ONLY — Live Road Distance
                  </span>
                  <h2 className="font-display text-2xl font-bold text-navy-900 mt-2">
                    {pickup} → {destination}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Routing provider:{' '}
                    {result.route.provider === 'google_maps_routes'
                      ? 'Google Maps Routes API'
                      : 'OpenStreetMap / OSRM Road Routing'}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold uppercase text-slate-500">
                    Estimated {tripType === 'round_trip' ? 'Round Trip' : 'One Way'} Fare
                  </div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-navy-900">
                    {formatINR(activeFare.estimated_fare)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5 text-gold-600" /> One-Way Road
                  </div>
                  <div className="text-lg font-extrabold text-navy-900 mt-1">
                    {result.route.distance_km} KM
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Route className="w-3.5 h-3.5 text-gold-600" /> Charged Distance
                  </div>
                  <div className="text-lg font-extrabold text-navy-900 mt-1">
                    {activeFare.total_distance_km} KM
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-gold-600" /> Est. Drive Time
                  </div>
                  <div className="text-lg font-extrabold text-navy-900 mt-1">
                    {result.route.duration_text}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Rate / KM</div>
                  <div className="text-lg font-extrabold text-navy-900 mt-1">
                    ₹{activeFare.rate_per_km}
                  </div>
                </div>
              </div>

              {/* Transparent itemized table */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden text-sm">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200 font-semibold text-navy-900">
                  <span>Fare Breakdown ({tripType === 'round_trip' ? 'Round Trip' : 'One Way'})</span>
                  <span>Amount</span>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="flex justify-between px-4 py-2.5">
                    <span className="text-slate-600">
                      Base Vehicle Fare ({activeFare.total_distance_km} KM × ₹{activeFare.rate_per_km}/KM)
                    </span>
                    <span className="font-bold text-navy-900">{formatINR(activeFare.base_fare)}</span>
                  </div>
                  <div className="flex justify-between px-4 py-2.5">
                    <span className="text-slate-600">Driver Allowance (separate)</span>
                    <span className="font-medium text-slate-800">{formatINR(activeFare.driver_allowance)}</span>
                  </div>
                  {activeFare.other_charges > 0 && (
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">Other Applicable Charges</span>
                      <span className="font-medium text-slate-800">{formatINR(activeFare.other_charges)}</span>
                    </div>
                  )}
                  <div className="flex justify-between px-4 py-3 bg-gold-50 font-bold text-navy-900">
                    <span>Estimated Total (Incl. Driver Allowance)</span>
                    <span>{formatINR(activeFare.estimated_total_with_extras)}</span>
                  </div>
                </div>
              </div>

              {/* Comparison Strip */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setTripType('one_way')}
                  className={`p-3 rounded-xl border text-left transition ${
                    tripType === 'one_way'
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="opacity-75">One Way ({result.one_way_fare.total_distance_km} KM)</div>
                  <div className="text-base font-bold mt-0.5">{formatINR(result.one_way_fare.estimated_fare)}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTripType('round_trip')}
                  className={`p-3 rounded-xl border text-left transition ${
                    tripType === 'round_trip'
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="opacity-75">Round Trip ({result.round_trip_fare.total_distance_km} KM)</div>
                  <div className="text-base font-bold mt-0.5">{formatINR(result.round_trip_fare.estimated_fare)}</div>
                </button>
              </div>

              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 text-xs text-slate-600 border border-slate-200">
                <Info className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{activeFare.toll_parking_note} This is an automated estimate; final confirmed quotation is provided by LEGEND TRAVELS.</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={proceedToBooking}
                  className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm transition shadow-lg"
                >
                  <CalendarCheck className="w-4 h-4" />
                  Book This Journey Now
                </button>
                <a
                  href={buildWhatsAppUrl({
                    pickup,
                    destination,
                    travelDate,
                    vehicleType: selectedVehicle?.vehicle_type || 'Tourist Vehicle',
                    distance: `${activeFare.total_distance_km} KM (${tripType === 'round_trip' ? 'Round Trip' : 'One Way'})`,
                    estimatedFare: formatINR(activeFare.estimated_fare),
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition shadow-lg"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enquire on WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
