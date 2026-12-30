import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, CalendarCheck, Luggage, Sparkles, Users, X } from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';

const CATEGORIES = [
  'All',
  '12 Seater Tourist Van',
  '17 Seater Tempo Traveller',
  '21 Seater Tempo Traveller',
  'Mini Bus',
  'Tourist Bus',
];

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [showInterior, setShowInterior] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getVehicles(category === 'All' ? {} : { vehicle_type: category })
      .then((res) => setVehicles(res.vehicles || []))
      .catch(() => setVehicles([]))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600">
          LEGEND TRAVELS Fleet
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          Tourist Vans, Tempo Travellers &amp; Buses
        </h1>
        <p className="text-slate-600 text-sm sm:text-base mt-2">
          Clean, comfortable, GPS-tracked vehicles with experienced chauffeurs for pilgrimages, weddings, corporate trips, and South India tours.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
              category === cat
                ? 'bg-navy-900 text-gold-400 shadow-md'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-gold-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
          <p className="text-slate-500">No vehicles found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col"
            >
              <div
                onClick={() => {
                  setSelected(v);
                  setShowInterior(false);
                }}
                className="relative h-56 bg-navy-950 cursor-pointer overflow-hidden group"
              >
                <img
                  src={resolveImageUrl(v.image)}
                  alt={v.vehicle_name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy-950/85 text-gold-300 text-xs font-bold">
                  {v.vehicle_type}
                </span>
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    v.availability === 'Available'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500 text-navy-950'
                  }`}
                >
                  {v.availability}
                </span>
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[11px] font-medium backdrop-blur-sm">
                  View Details &amp; Interior
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-lg text-navy-900 leading-snug">
                    {v.vehicle_name}
                  </h3>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold text-navy-900">₹{v.rate_per_km}</div>
                    <div className="text-[11px] text-slate-500">per km</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-3">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Users className="w-3.5 h-3.5 text-gold-600" /> {v.seating_capacity} Seater
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Luggage className="w-3.5 h-3.5 text-gold-600" /> {v.luggage_capacity}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-navy-900/5 text-navy-900 font-semibold">
                    {v.ac_type}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(v.facilities || []).slice(0, 4).map((fac) => (
                    <span
                      key={fac}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-gold-100/70 text-navy-900 font-medium"
                    >
                      {fac}
                    </span>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                  <Link
                    to={`/calculator?vehicle_id=${v.id}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 hover:border-navy-900 text-navy-900 text-xs font-semibold transition"
                  >
                    <Calculator className="w-3.5 h-3.5" /> Calculate Fare
                  </Link>
                  <Link
                    to={`/book?vehicle_id=${v.id}&vehicle_type=${encodeURIComponent(v.vehicle_type)}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 text-xs font-bold transition"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" /> Book Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-64 sm:h-72 bg-navy-950">
              <img
                src={resolveImageUrl(showInterior ? selected.interior_image : selected.image)}
                alt={selected.vehicle_name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 left-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowInterior(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    !showInterior ? 'bg-gold-400 text-navy-950' : 'bg-black/60 text-white'
                  }`}
                >
                  Exterior Photo
                </button>
                <button
                  type="button"
                  onClick={() => setShowInterior(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    showInterior ? 'bg-gold-400 text-navy-950' : 'bg-black/60 text-white'
                  }`}
                >
                  Interior View
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase text-gold-600">{selected.vehicle_type}</span>
                  <h2 className="font-display text-2xl font-bold text-navy-900">{selected.vehicle_name}</h2>
                </div>
                <div className="px-4 py-2 rounded-xl bg-navy-900 text-gold-400 font-bold text-lg">
                  ₹{selected.rate_per_km}/km
                </div>
              </div>
              <p className="text-sm text-slate-600">{selected.description}</p>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Seating</div>
                  <div className="font-bold text-navy-900">{selected.seating_capacity} Seats</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Type</div>
                  <div className="font-bold text-navy-900">{selected.ac_type}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500">Status</div>
                  <div className="font-bold text-emerald-700">{selected.availability}</div>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-gold-600" /> Facilities Included
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(selected.facilities || []).map((f) => (
                    <span
                      key={f}
                      className="px-3 py-1 rounded-full bg-gold-100 text-navy-900 text-xs font-semibold"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Link
                  to={`/calculator?vehicle_id=${selected.id}`}
                  className="flex-1 text-center py-3 rounded-xl border border-navy-900/20 text-navy-900 font-semibold text-sm hover:bg-slate-50"
                >
                  Calculate Fare
                </Link>
                <Link
                  to={`/book?vehicle_id=${selected.id}&vehicle_type=${encodeURIComponent(selected.vehicle_type)}`}
                  className="flex-1 text-center py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-bold text-sm"
                >
                  Book This Vehicle
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
