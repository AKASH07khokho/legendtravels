import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import ContactSection from '../components/ContactSection';
import IllustratedVan from '../components/IllustratedVan';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { BUSINESS_PHONE, buildWhatsAppUrl } from '../services/whatsapp';

const ROUTE_SHORTCUTS = [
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

export default function HomePage() {
  const navigate = useNavigate();
  const { lang, t } = useLanguage();

  const [business, setBusiness] = useState({
    name: 'LEGEND TRAVELS',
    phone: BUSINESS_PHONE,
    default_pickup: 'Cuddalore',
    service_area: 'Cuddalore, Tamil Nadu, India',
  });
  const [categories, setCategories] = useState([]);
  const [loadingFleet, setLoadingFleet] = useState(true);
  const [rateSummary, setRateSummary] = useState(null);
  const [quickPickup, setQuickPickup] = useState('Cuddalore');
  const [quickDest, setQuickDest] = useState('');
  const [quickCategory, setQuickCategory] = useState('mini21');
  const [trackRef, setTrackRef] = useState('');

  useEffect(() => {
    api
      .getBusiness()
      .then((res) => {
        if (res.business) {
          setBusiness(res.business);
          setQuickPickup(res.business.default_pickup || 'Cuddalore');
        }
        setRateSummary(res.fleet_rate_summary || null);
      })
      .catch(() => {});

    api
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => setCategories([]))
      .finally(() => setLoadingFleet(false));
  }, []);

  const handleQuickCalc = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      pickup: quickPickup || business.default_pickup || 'Cuddalore',
      destination: quickDest || 'Sabarimala',
      category_id: quickCategory,
    }).toString();
    navigate(`/calculator?${qs}`);
  };

  const handleQuickTrack = (e) => {
    e.preventDefault();
    if (!trackRef.trim()) return;
    navigate(`/book?tab=track&ref=${encodeURIComponent(trackRef.trim().toUpperCase())}`);
  };

  return (
    <div className="bg-cream-50 text-navy-900">
      {/* HERO: Forest Green, Cream & Citrus with Original Illustrated Van */}
      <section className="relative bg-navy-900 text-cream-50 overflow-hidden border-b-4 border-gold-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold-400/15 border border-gold-400/50 text-gold-300 text-xs font-extrabold uppercase tracking-widest">
                <MapPin className="w-3.5 h-3.5 text-gold-400" />
                {t('heroBadge')}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
                {t('heroTitle1')} <br />
                <span className="gold-text-shimmer">{t('heroTitle2')}</span>
              </h1>

              <p className="text-base sm:text-lg text-cream-100/90 max-w-xl leading-relaxed">
                {t('heroSubtitle')}
              </p>

              {rateSummary?.min_rate_per_km != null && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 border border-gold-400/40 text-sm font-bold text-gold-300">
                  Active Fleet Rate: ₹{rateSummary.min_rate_per_km}
                  {rateSummary.max_rate_per_km !== rateSummary.min_rate_per_km
                    ? `–₹${rateSummary.max_rate_per_km}`
                    : ''}
                  {t('perKm')}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={`/book?category_id=${encodeURIComponent(quickCategory)}`}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm shadow-lg transition"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {t('ctaBook')}
                </Link>
                <Link
                  to={`/calculator?category_id=${encodeURIComponent(quickCategory)}`}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-cream-50/10 hover:bg-cream-50/20 text-cream-50 border border-cream-50/35 font-bold text-sm transition"
                >
                  <Calculator className="w-4 h-4 text-gold-300" />
                  {t('ctaCalc')}
                </Link>
                <a
                  href={`tel:${business.phone}`}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-navy-950 hover:bg-navy-800 text-gold-300 border border-gold-400/40 font-bold text-sm transition"
                >
                  <Phone className="w-4 h-4" />
                  {t('ctaCall')}
                </a>
                <a
                  href={buildWhatsAppUrl({ pickup: business.default_pickup })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  {t('ctaWhatsApp')}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-xl rounded-3xl bg-navy-800/70 border-2 border-gold-400/40 p-4 sm:p-6 shadow-2xl">
                <IllustratedVan className="w-full h-auto" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-cream-100/80 border-t border-white/10 pt-3">
                  <span className="font-bold text-gold-300">{business.name}</span>
                  <span>{business.service_area}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK FARE ESTIMATE + TRACKING BAR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleQuickCalc}
            className="lg:col-span-8 bg-white rounded-2xl p-5 shadow-xl border border-cream-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label htmlFor="quick-pickup" className="block text-xs font-bold text-navy-900 mb-1">
                {t('pickup')}
              </label>
              <input
                id="quick-pickup"
                type="text"
                value={quickPickup}
                onChange={(e) => setQuickPickup(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="quick-dest" className="block text-xs font-bold text-navy-900 mb-1">
                {t('destination')}
              </label>
              <input
                id="quick-dest"
                type="text"
                value={quickDest}
                onChange={(e) => setQuickDest(e.target.value)}
                placeholder="Sabarimala"
                className="w-full px-3 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="quick-cat" className="block text-xs font-bold text-navy-900 mb-1">
                Vehicle
              </label>
              <select
                id="quick-cat"
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                className="w-full px-2 py-2.5 rounded-xl border border-navy-900/20 text-sm bg-cream-50"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.seating_capacity}-Seat
                  </option>
                ))}
                {categories.length === 0 && <option value="mini21">21-Seat</option>}
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-extrabold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Calculator className="w-4 h-4" />
                {t('ctaCalc')}
              </button>
            </div>
          </form>

          <form
            onSubmit={handleQuickTrack}
            className="lg:col-span-4 bg-navy-900 text-cream-50 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-2"
          >
            <label htmlFor="quick-track" className="text-xs font-extrabold uppercase tracking-wider text-gold-300">
              {t('trackTitle')}
            </label>
            <div className="flex gap-2">
              <input
                id="quick-track"
                type="text"
                value={trackRef}
                onChange={(e) => setTrackRef(e.target.value.toUpperCase())}
                placeholder="LT-XXXXXXXXXX"
                className="flex-1 px-3 py-2 rounded-xl bg-navy-950 border border-white/20 text-sm text-cream-50 placeholder:text-cream-100/40"
              />
              <button
                type="submit"
                aria-label="Track booking reference"
                className="px-4 py-2 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm inline-flex items-center gap-1"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-cream-100/65">{t('statusNote')}</p>
          </form>
        </div>
      </section>

      {/* ACTIVE FLEET (Stable IDs: van12, tempo17, mini21) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900">
              {t('fleetTitle')}
            </h2>
            <p className="text-sm text-navy-700 mt-1">{t('fleetSub')}</p>
          </div>
          <Link
            to="/vehicles"
            className="inline-flex items-center gap-1.5 text-sm font-extrabold text-navy-900 hover:underline"
          >
            View Details <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingFleet ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 bg-cream-200 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white border border-cream-200 text-center space-y-3">
            <p className="text-navy-900 font-semibold">{t('emptyFleet')}</p>
            <a
              href={`tel:${business.phone}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-gold-400 font-bold text-sm"
            >
              <Phone className="w-4 h-4" /> {business.phone}
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <article
                key={cat.id}
                data-category-id={cat.id}
                className="card-lift bg-white rounded-3xl overflow-hidden border border-cream-200 shadow-sm hover:shadow-xl flex flex-col"
              >
                <div className="relative h-56 bg-navy-950">
                  <img
                    src={`${import.meta.env.BASE_URL}${String(cat.image || 'images/legend-main.jpg').replace(/^\/+/, '')}`}
                    alt={lang === 'ta' ? cat.name_ta : cat.name_en}
                    loading="lazy"
                    className="w-full h-full object-cover object-center"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy-950/90 text-gold-400 text-xs font-extrabold">
                    ID: {cat.id}
                  </span>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-gold-400 text-navy-950 text-sm font-extrabold">
                    ₹{cat.rate_per_km}{t('perKm')}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-xl text-navy-900">
                    {lang === 'ta' ? cat.name_ta : cat.name_en}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-navy-700 mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-gold-600" />
                      {cat.seating_capacity} {t('seats')}
                    </span>
                    <span>•</span>
                    <span>{cat.ac_type}</span>
                    {typeof cat.physical_fleet_count === 'number' && (
                      <>
                        <span>•</span>
                        <span>{cat.physical_fleet_count} unit(s) configured</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-navy-700/80 mt-3 flex-1 leading-relaxed">
                    {lang === 'ta' ? cat.description_ta : cat.description_en}
                  </p>
                  <div className="mt-4 pt-4 border-t border-cream-200 grid grid-cols-2 gap-2.5">
                    <Link
                      to={`/calculator?category_id=${encodeURIComponent(cat.id)}`}
                      className="text-center py-2.5 rounded-xl border border-navy-900/20 text-navy-900 hover:bg-cream-100 text-xs font-bold"
                    >
                      {t('ctaCalc')}
                    </Link>
                    <Link
                      to={`/book?category_id=${encodeURIComponent(cat.id)}`}
                      className="text-center py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 text-xs font-extrabold"
                    >
                      {t('ctaBook')}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ROUTE SHORTCUTS */}
      <section className="bg-cream-100 border-y border-cream-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mb-5">
            {t('routesTitle')}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {ROUTE_SHORTCUTS.map((dest) => (
              <Link
                key={dest}
                to={`/calculator?pickup=${encodeURIComponent(business.default_pickup || 'Cuddalore')}&destination=${encodeURIComponent(dest)}&category_id=${encodeURIComponent(quickCategory)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-navy-900 hover:text-gold-400 border border-cream-200 text-sm font-bold text-navy-900 transition shadow-sm"
              >
                <MapPin className="w-3.5 h-3.5 text-gold-600" />
                {business.default_pickup || 'Cuddalore'} → {dest}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HONEST PROCESS NOTE (No invented reviews or fake live availability!) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-3xl bg-navy-900 text-cream-50 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-gold-400/30">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gold-400 text-navy-950 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-gold-300">
                Enquiry First. Operator-Confirmed Availability.
              </h3>
              <p className="text-sm text-cream-100/80 mt-1 max-w-2xl">
                Submitting an enquiry records a <strong>Pending</strong> request with a private reference number. Physical vehicle confirmation, final quotation, tolls, parking, and driver allowance are confirmed directly by our Cuddalore operator.
              </p>
            </div>
          </div>
          <Link
            to={`/book?category_id=${encodeURIComponent(quickCategory)}`}
            className="px-6 py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm whitespace-nowrap"
          >
            {t('ctaBook')}
          </Link>
        </div>
      </section>

      {/* CONTACT & MAP */}
      <ContactSection compact />
    </div>
  );
}
