import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calculator, MapPin, Search } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { api } from '../services/api';
import { getDestinationImage } from '../services/travelImages';

export default function DestinationsPage() {
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.getDestinations().then((res) => setDestinations(res.destinations || [])).catch(() => {});
  }, []);

  const filtered = destinations.filter(
    (d) =>
      d.destination_name.toLowerCase().includes(search.toLowerCase()) ||
      (d.state || '').toLowerCase().includes(search.toLowerCase()) ||
      (d.description || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleCustomSearch = (e) => {
    e.preventDefault();
    if (!search.trim()) return;
    navigate(`/calculator?pickup=Cuddalore&destination=${encodeURIComponent(search.trim())}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600">
          Smart Destination Search
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          Explore South India From Cuddalore
        </h1>
        <p className="text-slate-600 text-sm sm:text-base mt-2">
          Select a popular pilgrimage or holiday route below, or search any city in India for instant live road distance and fare calculation.
        </p>

        <form onSubmit={handleCustomSearch} className="mt-6 flex gap-2 max-w-xl mx-auto">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any Indian destination (e.g., Munnar, Velankanni)..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm inline-flex items-center gap-1.5 shrink-0 transition"
          >
            <Calculator className="w-4 h-4" /> Get Fare
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((d) => (
          <div
            key={d.id}
            className="group bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col"
          >
            <div className="relative h-48 overflow-hidden bg-navy-950">
              <SmartImage
                src={getDestinationImage(d.destination_name)}
                alt={`${d.destination_name} destination`}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <div className="text-[11px] font-semibold text-gold-300 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {d.state}
                </div>
                <h3 className="text-xl font-bold">Cuddalore to {d.destination_name}</h3>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-sm text-slate-600 flex-1">{d.description}</p>
              <div className="mt-4 pt-4 border-t border-slate-100 flex gap-2.5">
                <Link
                  to={`/calculator?pickup=Cuddalore&destination=${encodeURIComponent(d.destination_name)}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 text-xs font-bold transition"
                >
                  Live Distance &amp; Fare <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
