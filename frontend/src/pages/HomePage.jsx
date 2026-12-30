import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import Reveal from '../components/Reveal';
import { api, resolveImageUrl } from '../services/api';
import { BUSINESS_PHONE, buildWhatsAppUrl, formatINR } from '../services/whatsapp';

const MARQUEE_ROUTES = [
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
  const [vehicles, setVehicles] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [defaultRate, setDefaultRate] = useState(16);
  const [quickPickup, setQuickPickup] = useState('Cuddalore');
  const [quickDest, setQuickDest] = useState('');

  useEffect(() => {
    api.getVehicles().then((res) => setVehicles(res.vehicles || [])).catch(() => {});
    api.getDestinations(true).then((res) => setDestinations(res.destinations || [])).catch(() => {});
    api
      .getPricing()
      .then((res) => setDefaultRate(res.pricing?.default_rate_per_km || 16))
      .catch(() => {});
  }, []);

  const handleQuickCalc = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      pickup: quickPickup || 'Cuddalore',
      destination: quickDest || 'Sabarimala',
    }).toString();
    navigate(`/calculator?${qs}`);
  };

  return (
    <div className="bg-slate-50 overflow-hidden">
      {/* PREMIUM ANIMATED HERO */}
      <section className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white overflow-hidden border-b border-gold-500/30">
        <div className="absolute inset-0 hero-grid-pattern opacity-40 pointer-events-none" />
        <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-gold-500/15 blur-3xl animate-glow-pulse pointer-events-none" />
        <div className="absolute -bottom-32 right-0 w-[460px] h-[460px] rounded-full bg-navy-600/30 blur-3xl animate-glow-pulse pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <div className="animate-fade-up inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/15 border border-gold-400/40 text-gold-300 text-xs font-bold uppercase tracking-[0.18em] backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5 text-gold-400" />
                Cuddalore, Tamil Nadu • Trusted Tourist Rentals
              </div>

              <h1 className="animate-fade-up-delay-1 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
                WELCOME TO <br />
                <span className="gold-text-shimmer">LEGEND TRAVELS</span>
              </h1>

              <p className="animate-fade-up-delay-1 text-xl sm:text-2xl font-semibold text-gold-200 tracking-wide">
                &ldquo;Travel Together, Explore Together!&rdquo;
              </p>

              <p className="animate-fade-up-delay-2 text-base sm:text-lg text-slate-200/90 max-w-xl leading-relaxed">
                Reliable Tourist Van, Tempo Traveller, Mini Bus &amp; Tourist Bus Rental Services for pilgrimages, weddings, family tours, and corporate trips — starting at just{' '}
                <span className="text-gold-300 font-bold">₹{defaultRate}/KM</span>.
              </p>

              <div className="animate-fade-up-delay-3 flex flex-wrap gap-3 pt-1">
                <Link
                  to="/book"
                  className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 hover:brightness-110 text-navy-950 font-extrabold text-sm shadow-xl shadow-gold-500/25 transition-all hover:scale-[1.03]"
                >
                  <CalendarCheck className="w-4 h-4" />
                  Book Your Vehicle
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/calculator"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/30 font-semibold text-sm backdrop-blur-md transition-all hover:scale-[1.02]"
                >
                  <Calculator className="w-4 h-4 text-gold-300" />
                  Calculate Travel Fare
                </Link>
                <a
                  href={buildWhatsAppUrl({ pickup: 'Cuddalore' })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg transition-all hover:scale-[1.02]"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Enquiry
                </a>
                <a
                  href={`tel:${BUSINESS_PHONE}`}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-navy-950/70 hover:bg-navy-800 text-gold-300 border border-gold-400/40 font-semibold text-sm transition-all hover:scale-[1.02]"
                >
                  <Phone className="w-4 h-4" />
                  Call Now
                </a>
              </div>

              {/* Hero Stat Pills */}
              <div className="animate-fade-up-delay-3 grid grid-cols-3 gap-3 pt-4 max-w-md">
                {[
                  { value: `₹${defaultRate}/KM`, label: 'Transparent Rate' },
                  { value: '12–45', label: 'Seater Fleet' },
                  { value: '24/7', label: 'Live Support' },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 backdrop-blur-sm"
                  >
                    <div className="text-lg sm:text-xl font-extrabold text-gold-400 leading-none">
                      {s.value}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1 font-medium">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Clear Unobstructed Main Vehicle Showcase */}
            <div className="lg:col-span-6 flex justify-center animate-slide-in-right">
              <div className="relative w-full max-w-[500px] animate-float-slow">
                {/* Soft Gold Aura */}
                <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-gold-500/50 via-gold-300/20 to-navy-500/30 blur-lg opacity-80" />

                {/* Floating Top-Left Badge */}
                <div className="hidden sm:flex items-center gap-2 absolute -top-4 -left-4 z-20 px-4 py-2 rounded-2xl bg-white text-navy-900 shadow-2xl border border-gold-400/50 animate-float-badge">
                  <Award className="w-4 h-4 text-gold-600" />
                  <span className="text-xs font-extrabold tracking-wide">TN-31 • CUDDALORE</span>
                </div>

                {/* Floating Bottom-Right Rate Badge */}
                <div
                  className="hidden sm:flex items-center gap-2 absolute -bottom-4 -right-4 z-20 px-4 py-2.5 rounded-2xl bg-navy-950 text-white shadow-2xl border border-gold-400/60 animate-float-badge"
                  style={{ animationDelay: '1.2s' }}
                >
                  <Star className="w-4 h-4 text-gold-400 fill-gold-400" />
                  <div className="leading-tight">
                    <div className="text-xs font-extrabold text-gold-400">₹{defaultRate}/KM Base</div>
                    <div className="text-[10px] text-slate-300">AC Luxury Fleet</div>
                  </div>
                </div>

                <div className="relative rounded-[1.75rem] overflow-hidden border-2 border-gold-400/70 bg-white shadow-2xl">
                  <img
                    src={`${import.meta.env.BASE_URL}images/legend-main.jpg`}
                    alt="LEGEND TRAVELS Official Tourist Vehicle"
                    className="w-full h-auto aspect-square object-cover object-center block"
                  />
                  <div className="bg-navy-950 px-5 py-3.5 flex items-center justify-between border-t border-gold-400/40">
                    <div>
                      <div className="text-gold-400 font-display font-bold text-sm tracking-wider">
                        LEGEND TRAVELS
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Your Journey, Our Responsibility.
                      </div>
                    </div>
                    <Link
                      to="/book"
                      className="px-3.5 py-1.5 rounded-full bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-xs transition"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INFINITE ROUTE MARQUEE STRIP */}
      <div className="bg-gold-400 text-navy-950 py-2.5 overflow-hidden border-y border-gold-500/40 shadow-inner">
        <div className="marquee-track">
          {[...MARQUEE_ROUTES, ...MARQUEE_ROUTES].map((route, i) => (
            <Link
              key={`${route}-${i}`}
              to={`/calculator?pickup=Cuddalore&destination=${encodeURIComponent(route)}`}
              className="inline-flex items-center gap-2 mx-5 text-xs sm:text-sm font-extrabold uppercase tracking-wider hover:underline whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              Cuddalore → {route}
            </Link>
          ))}
        </div>
      </div>

      {/* ELEVATED INSTANT FARE CALCULATOR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4">
        <Reveal>
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-gold-400/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gold-100/60 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold-600">
                    Live Road Routing
                  </span>
                  <h2 className="font-display text-2xl font-bold text-navy-900">
                    Instant Distance &amp; Fare Calculator
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-navy-900 text-gold-400 text-xs font-bold">
                  Example: 350 KM × ₹{defaultRate} = {formatINR(350 * defaultRate)}
                </span>
              </div>

              <form onSubmit={handleQuickCalc} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
                <div className="md:col-span-4">
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">
                    Pickup Location
                  </label>
                  <input
                    type="text"
                    value={quickPickup}
                    onChange={(e) => setQuickPickup(e.target.value)}
                    placeholder="e.g., Cuddalore"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:border-gold-500 focus:outline-none transition"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">
                    Destination
                  </label>
                  <input
                    type="text"
                    value={quickDest}
                    onChange={(e) => setQuickDest(e.target.value)}
                    placeholder="e.g., Sabarimala, Tirupati, Ooty"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:border-gold-500 focus:outline-none transition"
                  />
                </div>
                <div className="md:col-span-4">
                  <button
                    type="submit"
                    className="group w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm transition shadow-lg h-[46px]"
                  >
                    <Calculator className="w-4 h-4" />
                    Calculate Live Fare
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-xs font-semibold text-slate-500">Quick Routes:</span>
                {['Sabarimala', 'Tirupati', 'Rameswaram', 'Ooty', 'Kodaikanal', 'Madurai'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setQuickDest(d)}
                    className={`text-xs px-3 py-1 rounded-full font-semibold transition ${
                      quickDest === d
                        ? 'bg-navy-900 text-gold-400'
                        : 'bg-slate-100 hover:bg-gold-100 text-navy-900'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* TRUST & SERVICE HIGHLIGHTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: ShieldCheck, title: 'Safe & Verified Drivers', desc: 'Experienced hill, temple & highway chauffeurs' },
            { icon: Star, title: `₹${defaultRate}/KM Clear Pricing`, desc: 'Transparent distance billing, no surprises' },
            { icon: Users, title: '12 to 45 Seater Fleet', desc: 'Vans, Tempo Travellers, Mini & Tourist Buses' },
            { icon: Phone, title: '24/7 Booking Support', desc: `Direct line: ${BUSINESS_PHONE}` },
          ].map((item, idx) => (
            <Reveal key={item.title} delay={idx * 80}>
              <div className="card-lift bg-white rounded-2xl p-5 border border-slate-200 hover:border-gold-400/70 shadow-sm hover:shadow-xl h-full">
                <div className="w-11 h-11 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center mb-3.5 shadow-md">
                  <item.icon className="w-5 h-5" />
                </div>
                <div className="font-bold text-navy-900 text-sm">{item.title}</div>
                <div className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* VEHICLES FOR EVERY GROUP SIZE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
                Our Premium Fleet
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                Vehicles For Every Group Size
              </h2>
            </div>
            <Link
              to="/vehicles"
              className="group inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-gold-600 transition"
            >
              View All Vehicles
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vehicles.slice(0, 6).map((v, idx) => (
            <Reveal key={v.id} delay={idx * 70}>
              <div className="card-lift group bg-white rounded-3xl overflow-hidden border border-slate-200 hover:border-gold-400/70 shadow-sm hover:shadow-2xl flex flex-col h-full">
                <div className="relative h-64 overflow-hidden bg-navy-950">
                  <img
                    src={resolveImageUrl(v.image)}
                    alt={v.vehicle_name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy-950/90 text-gold-300 text-xs font-bold border border-gold-400/30 backdrop-blur-sm">
                    {v.vehicle_type}
                  </span>
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold shadow ${
                      v.availability === 'Available'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-400 text-navy-950'
                    }`}
                  >
                    {v.availability}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                    <span className="text-xs font-semibold bg-navy-950/75 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                      {v.seating_capacity} Seats • {v.ac_type}
                    </span>
                    <span className="text-sm font-extrabold bg-gold-400 text-navy-950 px-3 py-1 rounded-lg shadow">
                      ₹{v.rate_per_km}/km
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-lg text-navy-900 group-hover:text-navy-700 transition">
                    {v.vehicle_name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 flex-1 leading-relaxed">
                    {v.description}
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                    <Link
                      to={`/calculator?vehicle_id=${v.id}`}
                      className="text-center py-2.5 rounded-xl border border-navy-900/20 text-navy-900 hover:bg-navy-900/5 text-xs font-bold transition"
                    >
                      Estimate Fare
                    </Link>
                    <Link
                      to={`/book?vehicle_id=${v.id}&vehicle_type=${encodeURIComponent(v.vehicle_type)}`}
                      className="text-center py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 text-xs font-bold transition shadow"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS (3-STEP JOURNEY) */}
      <section className="bg-navy-950 text-white py-16 relative overflow-hidden">
        <div className="absolute inset-0 hero-grid-pattern opacity-30 pointer-events-none" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-400">
                Simple &amp; Fast Booking
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
                Book Your Journey in 3 Easy Steps
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: Navigation,
                title: 'Enter Pickup & Destination',
                desc: 'Choose any city in South India and get live road distance and travel time automatically.',
              },
              {
                step: '02',
                icon: Calculator,
                title: 'Check ₹16/KM Fare Estimate',
                desc: 'Compare One-Way and Round-Trip totals with driver allowance and toll notes shown clearly.',
              },
              {
                step: '03',
                icon: CalendarCheck,
                title: 'Confirm & Travel Comfortably',
                desc: 'Submit your enquiry online to get a booking reference and instant WhatsApp confirmation.',
              },
            ].map((item, idx) => (
              <Reveal key={item.step} delay={idx * 100}>
                <div className="card-lift rounded-3xl bg-white/5 border border-gold-400/20 hover:border-gold-400/60 p-7 backdrop-blur-sm h-full">
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-gold-400 text-navy-950 flex items-center justify-center shadow-lg">
                      <item.icon className="w-6 h-6" />
                    </div>
                    <span className="font-display text-4xl font-bold text-gold-400/30">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-white">{item.title}</h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="bg-slate-100 py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
                  Top Routes From Cuddalore
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                  Popular Destinations
                </h2>
              </div>
              <Link
                to="/destinations"
                className="group inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-gold-600 transition"
              >
                Explore All Routes
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {destinations.slice(0, 10).map((d, idx) => (
              <Reveal key={d.id} delay={idx * 45}>
                <Link
                  to={`/calculator?pickup=Cuddalore&destination=${encodeURIComponent(d.destination_name)}`}
                  className="card-lift group relative rounded-2xl overflow-hidden bg-navy-950 h-48 shadow-sm hover:shadow-xl block"
                >
                  <img
                    src={resolveImageUrl(d.image)}
                    alt={d.destination_name}
                    className="w-full h-full object-cover object-center opacity-75 group-hover:scale-110 transition duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-gold-300 uppercase tracking-wider">
                        Cuddalore →
                      </div>
                      <div className="text-lg font-bold text-white leading-tight">
                        {d.destination_name}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">{d.state}</div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-gold-400 text-navy-950 flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL LUXURY CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Reveal>
          <div className="rounded-3xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white p-8 sm:p-12 relative overflow-hidden shadow-2xl border border-gold-400/30">
            <div className="absolute -right-12 -top-12 w-72 h-72 rounded-full bg-gold-500/20 blur-3xl animate-glow-pulse pointer-events-none" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                  Planning a Pilgrimage, Wedding, or Family Tour?
                </h2>
                <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
                  Get instant road-distance calculation and a confirmed quotation from Cuddalore&apos;s trusted tourist vehicle rental service.
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-gold-300 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Well-maintained AC fleet
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Transparent ₹{defaultRate}/km billing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> On-time pickup guarantee
                  </span>
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <Link
                  to="/book"
                  className="text-center px-6 py-3.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-navy-950 font-extrabold text-sm shadow-lg transition hover:scale-[1.02]"
                >
                  Book Your Vehicle
                </Link>
                <a
                  href={`tel:${BUSINESS_PHONE}`}
                  className="text-center px-6 py-3.5 rounded-xl border border-gold-400/50 hover:bg-white/10 text-white font-semibold text-sm transition"
                >
                  Call {BUSINESS_PHONE}
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
