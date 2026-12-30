import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ContactSection from '../components/ContactSection';
import Reveal from '../components/Reveal';
import SmartImage from '../components/SmartImage';
import { api, resolveImageUrl } from '../services/api';
import {
  HERO_SCENIC_BG,
  SERVICES_SCENIC_BG,
  getDestinationImage,
} from '../services/travelImages';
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

const FEATURED_FALLBACK_FLEET = [
  {
    id: 'fallback-12',
    vehicle_name: '12-Seater Tourist Van',
    vehicle_type: '12 Seater Tourist Van',
    seating_capacity: 12,
    ac_type: 'AC',
    rate_per_km: 16,
    availability: 'Available',
    description:
      'Ideal for small family pilgrimages, Pondicherry coastal outings, airport drops, and weekend getaways from Cuddalore.',
  },
  {
    id: 'fallback-17',
    vehicle_name: '17-Seater Tourist Van',
    vehicle_type: '17 Seater Tempo Traveller',
    seating_capacity: 17,
    ac_type: 'AC',
    rate_per_km: 16,
    availability: 'Available',
    description:
      'Our most requested vehicle for Sabarimala, Tirupati, Rameswaram, and hill-station group tours.',
  },
  {
    id: 'fallback-21',
    vehicle_name: '21-Seater Mini Bus',
    vehicle_type: '21 Seater Tempo Traveller',
    seating_capacity: 21,
    ac_type: 'AC',
    rate_per_km: 16,
    availability: 'Available',
    description:
      'Spacious executive seating built for wedding guests, extended family trips, and South India temple circuits.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Karthikeyan R.',
    route: 'Cuddalore → Sabarimala',
    text: 'Booked a 17-seater Tempo Traveller for our Ayyappa pilgrimage. Clean vehicle, punctual pickup, and the driver handled the hill roads smoothly.',
  },
  {
    name: 'Priya Dharshini S.',
    route: 'Cuddalore → Kodaikanal',
    text: 'Transparent ₹16/km pricing with zero hidden surprises. Our whole family enjoyed a safe and comfortable three-day hill-station tour.',
  },
  {
    name: 'Senthil M.',
    route: 'Cuddalore → Tirupati',
    text: 'On-time departure and very polite driver. Booking through WhatsApp and tracking the estimate online was super easy.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [defaultRate, setDefaultRate] = useState(16);
  const [quickPickup, setQuickPickup] = useState('Cuddalore');
  const [quickDest, setQuickDest] = useState('');
  const [videoMuted, setVideoMuted] = useState(true);

  useEffect(() => {
    api.getVehicles().then((res) => setVehicles(res.vehicles || [])).catch(() => {});
    api.getDestinations(true).then((res) => setDestinations(res.destinations || [])).catch(() => {});
    api
      .getPricing()
      .then((res) => setDefaultRate(res.pricing?.default_rate_per_km || 16))
      .catch(() => {});
  }, []);

  const displayedFleet = vehicles.length > 0 ? vehicles.slice(0, 3) : FEATURED_FALLBACK_FLEET;

  const displayedDestinations =
    destinations.length > 0
      ? destinations.slice(0, 10)
      : MARQUEE_ROUTES.map((name, idx) => ({
          id: idx + 1,
          destination_name: name,
          state: name === 'Sabarimala' || name === 'Kerala' ? 'Kerala' : name === 'Tirupati' ? 'Andhra Pradesh' : name === 'Bangalore' ? 'Karnataka' : name === 'Pondicherry' ? 'Puducherry' : 'Tamil Nadu',
        }));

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
      {/* 1 & 2. FULL-SCREEN CRYSTAL-CLEAR BACKGROUND VIDEO HERO */}
      <section className="relative min-h-[90vh] flex items-center bg-navy-950 text-white overflow-hidden">
        <video
          src={`${import.meta.env.BASE_URL}videos/hero-bg.mp4`}
          poster={HERO_SCENIC_BG}
          autoPlay
          loop
          muted={videoMuted}
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full object-cover object-center"
          style={{
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
            willChange: 'transform',
            filter: 'contrast(1.04) saturate(1.06)',
          }}
        />
        {/* Clean subtle left-side readability gradient only — keeps the video sharp & unblurred */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(6,19,37,0.68) 0%, rgba(6,19,37,0.28) 48%, rgba(6,19,37,0.0) 80%)',
          }}
        />
        <button
          type="button"
          onClick={() => setVideoMuted((m) => !m)}
          aria-label={videoMuted ? 'Unmute background video' : 'Mute background video'}
          className="absolute bottom-5 right-5 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-navy-950/75 hover:bg-navy-900 border border-gold-400/40 text-gold-300 text-xs font-bold backdrop-blur-md shadow-lg transition"
        >
          {videoMuted ? (
            <>
              <VolumeX className="w-4 h-4" /> Sound Off
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" /> Sound On
            </>
          )}
        </button>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 w-full">
          <div className="max-w-3xl space-y-6">
            <div className="animate-fade-up inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/20 border border-gold-400/50 text-gold-300 text-xs font-bold uppercase tracking-[0.2em] backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              LEGEND TRAVELS • Cuddalore, Tamil Nadu
            </div>

            <h1 className="animate-fade-up-delay-1 font-display text-4xl sm:text-6xl lg:text-7xl font-bold leading-[1.08] tracking-tight">
              Your Journey, <br />
              <span className="gold-text-shimmer">Our Responsibility</span>
            </h1>

            <p className="animate-fade-up-delay-2 text-lg sm:text-xl text-slate-200 max-w-2xl leading-relaxed">
              Explore Every Destination with Comfort, Safety and Affordable Travel. Clean AC Tourist Vans, Tempo Travellers &amp; Mini Buses starting at{' '}
              <span className="text-gold-300 font-extrabold">₹{defaultRate}/KM</span>.
            </p>

            <div className="animate-fade-up-delay-3 flex flex-wrap gap-3 pt-2">
              <Link
                to="/book"
                className="group inline-flex items-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 hover:brightness-110 text-navy-950 font-extrabold text-sm shadow-2xl shadow-gold-500/30 transition-all hover:scale-[1.03]"
              >
                <CalendarCheck className="w-4 h-4" />
                Book Your Trip
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/calculator"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-white/12 hover:bg-white/22 text-white border border-white/35 font-semibold text-sm backdrop-blur-md transition-all hover:scale-[1.02]"
              >
                <Calculator className="w-4 h-4 text-gold-300" />
                Trip Distance &amp; Fare
              </Link>
              <a
                href={buildWhatsAppUrl({ pickup: 'Cuddalore' })}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg transition-all hover:scale-[1.02]"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
              <a
                href={`tel:${BUSINESS_PHONE}`}
                className="inline-flex items-center gap-2 px-5 py-4 rounded-xl bg-navy-950/75 hover:bg-navy-800 text-gold-300 border border-gold-400/40 font-semibold text-sm backdrop-blur-sm transition-all hover:scale-[1.02]"
              >
                <Phone className="w-4 h-4" />
                {BUSINESS_PHONE}
              </a>
            </div>

            <div className="animate-fade-up-delay-3 grid grid-cols-3 gap-3 pt-5 max-w-lg">
              {[
                { value: `₹${defaultRate}/KM`, label: 'Base Rental Rate' },
                { value: '12–21+', label: 'Seater Vehicles' },
                { value: '24/7', label: 'Booking Support' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl bg-navy-950/60 border border-white/15 px-4 py-3 backdrop-blur-md"
                >
                  <div className="text-xl sm:text-2xl font-extrabold text-gold-400 leading-none">
                    {s.value}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ROUTE MARQUEE STRIP */}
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

      {/* QUICK TRIP CALCULATOR BAR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-2">
        <Reveal>
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-gold-400/35">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-gold-600">
                  Real Road Routing
                </span>
                <h2 className="font-display text-2xl font-bold text-navy-900">
                  Smart Trip Distance &amp; Price Calculator
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-navy-900 text-gold-400 text-xs font-bold">
                Example: 350 KM × ₹{defaultRate} = {formatINR(350 * defaultRate)}
              </span>
            </div>

            <form onSubmit={handleQuickCalc} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-navy-900 mb-1.5">
                  Starting Location
                </label>
                <input
                  type="text"
                  value={quickPickup}
                  onChange={(e) => setQuickPickup(e.target.value)}
                  placeholder="e.g., Cuddalore"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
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
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-4">
                <button
                  type="submit"
                  className="group w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm transition shadow-lg h-[46px]"
                >
                  <Calculator className="w-4 h-4" />
                  Calculate Estimated Price
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </form>
          </div>
        </Reveal>
      </section>

      {/* 4. ABOUT LEGEND TRAVELS (Featuring Real Uploaded Bus Photo Clearly) */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <Reveal className="lg:col-span-6">
            <div className="relative max-w-[500px] mx-auto">
              <div className="hidden sm:flex items-center gap-2 absolute -top-4 -left-4 z-20 px-4 py-2 rounded-2xl bg-white text-navy-900 shadow-xl border border-gold-400/50 animate-float-badge">
                <Award className="w-4 h-4 text-gold-600" />
                <span className="text-xs font-extrabold tracking-wide">TN-31 • CUDDALORE</span>
              </div>
              <div className="rounded-[2rem] overflow-hidden border-2 border-gold-400/70 shadow-2xl bg-white">
                <img
                  src={`${import.meta.env.BASE_URL}images/legend-main.jpg`}
                  alt="LEGEND TRAVELS Official Tourist Vehicle in Cuddalore"
                  className="w-full h-auto aspect-square object-cover object-center block"
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={120} className="lg:col-span-6 space-y-5">
            <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
              About LEGEND TRAVELS
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 leading-tight">
              Cuddalore&apos;s Trusted Group Travel Partner
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Based in <strong>Cuddalore, Tamil Nadu</strong>, <strong>LEGEND TRAVELS</strong> provides reliable, well-maintained tourist vans, tempo travellers, and mini buses for family vacations, Sabarimala &amp; Tirupati pilgrimages, weddings, and corporate outings across South India.
            </p>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              We believe in transparent <strong>₹{defaultRate}/km</strong> pricing, punctual pickups, and safe driving — so every group can travel together with complete peace of mind.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                'Transparent ₹16/km base rate',
                'Experienced highway & hill drivers',
                'Clean & well-maintained vehicles',
                '24/7 direct phone & WhatsApp support',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5 text-sm font-semibold text-navy-900">
                  <CheckCircle2 className="w-5 h-5 text-gold-600 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 flex flex-wrap gap-3">
              <Link
                to="/vehicles"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm transition shadow"
              >
                Explore Our Fleet <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`tel:${BUSINESS_PHONE}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-navy-900/25 hover:bg-slate-100 text-navy-900 font-bold text-sm transition"
              >
                <Phone className="w-4 h-4" /> Call {BUSINESS_PHONE}
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. OUR VEHICLES (3 Featured Professional Cards) */}
      <section className="bg-slate-100 py-16 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
                  Our Vehicles
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                  Vehicles For Every Group Size
                </h2>
              </div>
              <Link
                to="/vehicles"
                className="group inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-gold-600 transition"
              >
                View Full Fleet
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayedFleet.map((v, idx) => (
              <Reveal key={v.id} delay={idx * 90}>
                <div className="card-lift group bg-white rounded-3xl overflow-hidden border border-slate-200 hover:border-gold-400/70 shadow-sm hover:shadow-2xl flex flex-col h-full">
                  <div className="relative h-64 overflow-hidden bg-navy-950">
                    <SmartImage
                      src={resolveImageUrl(v.image)}
                      alt={v.vehicle_name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy-950/90 text-gold-300 text-xs font-bold border border-gold-400/30">
                      {v.seating_capacity}-Seater
                    </span>
                    <span className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-gold-400 text-navy-950 text-sm font-extrabold shadow">
                      ₹{v.rate_per_km}/km
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-bold text-xl text-navy-900">{v.vehicle_name}</h3>
                    <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 mt-2">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-gold-600" /> {v.seating_capacity} Seats
                      </span>
                      <span>•</span>
                      <span>{v.ac_type}</span>
                      <span>•</span>
                      <span className="text-emerald-700">{v.availability}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-3 flex-1 leading-relaxed">
                      {v.description}
                    </p>
                    <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                      <Link
                        to={String(v.id).startsWith('fallback') ? '/calculator' : `/calculator?vehicle_id=${v.id}`}
                        className="text-center py-2.5 rounded-xl border border-navy-900/20 text-navy-900 hover:bg-navy-900/5 text-xs font-bold transition"
                      >
                        Calculate Fare
                      </Link>
                      <Link
                        to={`/book?vehicle_type=${encodeURIComponent(v.vehicle_type)}`}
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
        </div>
      </section>

      {/* 6. WHY CHOOSE US (Scenic Background + Dark Overlay) */}
      <section className="relative py-20 text-white overflow-hidden bg-navy-950">
        <SmartImage
          src={SERVICES_SCENIC_BG}
          alt="Open scenic highway road for travel services"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-navy-950/75" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-400">
                Why Choose Us
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
                Travel With Confidence Every Kilometre
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: 'Safety First',
                desc: 'Experienced chauffeurs trained for highways, ghat roads, and long pilgrimage routes.',
              },
              {
                icon: Star,
                title: `₹${defaultRate}/KM Clear Rates`,
                desc: 'Honest distance-based estimation with tolls, parking, and driver allowance clearly explained.',
              },
              {
                icon: Clock,
                title: 'On-Time Pickup',
                desc: 'Punctual departures from your doorstep in Cuddalore and surrounding areas.',
              },
              {
                icon: Phone,
                title: '24/7 Support',
                desc: `Reach our team anytime by phone or WhatsApp on ${BUSINESS_PHONE}.`,
              },
            ].map((item, idx) => (
              <Reveal key={item.title} delay={idx * 80}>
                <div className="card-lift rounded-2xl bg-white/10 border border-white/15 hover:border-gold-400/60 p-6 backdrop-blur-md h-full">
                  <div className="w-12 h-12 rounded-xl bg-gold-400 text-navy-950 flex items-center justify-center mb-4 shadow-lg">
                    <item.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-lg text-white">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-200 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. POPULAR TOURIST DESTINATIONS (Distinct High-Res Photos) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
                Top Routes From Cuddalore
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                Popular Tourist Destinations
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
          {displayedDestinations.map((d, idx) => (
            <Reveal key={d.id} delay={idx * 45}>
              <Link
                to={`/calculator?pickup=Cuddalore&destination=${encodeURIComponent(d.destination_name)}`}
                className="card-lift group relative rounded-2xl overflow-hidden bg-navy-950 h-52 shadow-sm hover:shadow-xl block"
              >
                <SmartImage
                  src={getDestinationImage(d.destination_name)}
                  alt={`${d.destination_name} tourist destination`}
                  className="w-full h-full object-cover object-center group-hover:scale-110 transition duration-700"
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
      </section>

      {/* 8. HOW BOOKING WORKS */}
      <section className="bg-navy-950 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-400">
                Simple Process
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
                How Booking Works
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: Navigation,
                title: 'Enter Pickup & Destination',
                desc: 'Use our trip calculator to get real road distance and travel time automatically.',
              },
              {
                step: '02',
                icon: Calculator,
                title: 'Review ₹16/KM Estimate',
                desc: 'Pick your 12, 17, or 21-seater vehicle and compare one-way vs round-trip fares.',
              },
              {
                step: '03',
                icon: CalendarCheck,
                title: 'Confirm & Travel Safely',
                desc: 'Submit your booking to receive a reference number and confirm via call or WhatsApp.',
              },
            ].map((item, idx) => (
              <Reveal key={item.step} delay={idx * 100}>
                <div className="card-lift rounded-3xl bg-white/5 border border-gold-400/20 hover:border-gold-400/60 p-7 h-full">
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

      {/* 9. CUSTOMER TESTIMONIALS */}
      <section className="bg-slate-100 py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold-600">
                Customer Reviews
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                What Our Travellers Say
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, idx) => (
              <Reveal key={t.name} delay={idx * 90}>
                <div className="card-lift bg-white rounded-3xl p-7 border border-slate-200 shadow-sm hover:shadow-xl flex flex-col h-full">
                  <Quote className="w-8 h-8 text-gold-400 mb-3" />
                  <p className="text-sm text-slate-600 leading-relaxed flex-1">
                    &ldquo;{t.text}&rdquo;
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-navy-900 text-sm">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.route}</div>
                    </div>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className="w-3.5 h-3.5 text-gold-500 fill-gold-500" />
                      ))}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10. CONTACT SECTION & GOOGLE MAPS */}
      <ContactSection compact />
    </div>
  );
}
