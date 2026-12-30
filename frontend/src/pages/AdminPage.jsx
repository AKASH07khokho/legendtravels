import { useEffect, useState } from 'react';
import {
  Bus,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Edit3,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  Settings,
  Shield,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../services/whatsapp';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

const VEHICLE_TYPES = [
  '12 Seater Tourist Van',
  '17 Seater Tempo Traveller',
  '21 Seater Tempo Traveller',
  'Mini Bus',
  'Tourist Bus',
];

const EMPTY_VEHICLE = {
  vehicle_name: '',
  seating_capacity: 17,
  vehicle_type: '17 Seater Tempo Traveller',
  ac_type: 'AC',
  rate_per_km: 16,
  image: '/images/hero-bus.png',
  interior_image: '/images/bus-interior.png',
  luggage_capacity: '15 Bags + Carrier',
  facilities: 'AC, Pushback Seats, Music System, Charging Points',
  description: '',
  availability: 'Available',
};

export default function AdminPage() {
  const { admin, loginAdmin, logoutAdmin } = useAuth();
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [messages, setMessages] = useState([]);
  const [pricing, setPricing] = useState(null);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [toast, setToast] = useState('');

  // Modals
  const [vehicleModal, setVehicleModal] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [vehicleForm, setVehicleForm] = useState(EMPTY_VEHICLE);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [editingBooking, setEditingBooking] = useState(null);
  const [bookingUpdate, setBookingUpdate] = useState({
    booking_status: 'pending',
    final_fare: '',
    driver_allowance: 500,
    other_charges: 0,
    admin_notes: '',
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = async () => {
    try {
      const [dash, vRes, bRes, pRes, mRes] = await Promise.all([
        api.getAdminDashboard(),
        api.getVehicles(),
        api.getAdminBookings({
          status: bookingFilter,
          q: bookingSearch,
          ...(dateFrom ? { date_from: dateFrom } : {}),
          ...(dateTo ? { date_to: dateTo } : {}),
        }),
        api.getPricing(),
        api.getAdminMessages().catch(() => ({ messages: [] })),
      ]);
      setStats(dash.stats);
      setVehicles(vRes.vehicles || []);
      setBookings(bRes.bookings || []);
      setPricing(pRes.pricing);
      setMessages(mRes.messages || []);
    } catch (err) {
      showToast(err.message);
    }
  };

  useEffect(() => {
    if (admin) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin, bookingFilter]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await loginAdmin(loginForm.username, loginForm.password);
    } catch (err) {
      setLoginError(err.message || 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const openNewVehicle = () => {
    setEditingVehicleId(null);
    setVehicleForm({
      ...EMPTY_VEHICLE,
      rate_per_km: pricing?.default_rate_per_km || 16,
    });
    setVehicleModal(true);
  };

  const openEditVehicle = (v) => {
    setEditingVehicleId(v.id);
    setVehicleForm({
      vehicle_name: v.vehicle_name,
      seating_capacity: v.seating_capacity,
      vehicle_type: v.vehicle_type,
      ac_type: v.ac_type,
      rate_per_km: v.rate_per_km,
      image: v.image,
      interior_image: v.interior_image,
      luggage_capacity: v.luggage_capacity,
      facilities: v.facilities_text || (v.facilities || []).join(', '),
      description: v.description || '',
      availability: v.availability,
    });
    setVehicleModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await api.uploadVehicleImage(file);
      setVehicleForm((prev) => ({ ...prev, image: res.image_url }));
      showToast('Image uploaded successfully!');
    } catch (err) {
      showToast(err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    try {
      if (editingVehicleId) {
        await api.updateVehicle(editingVehicleId, vehicleForm);
        showToast('Vehicle updated.');
      } else {
        await api.createVehicle(vehicleForm);
        showToast('New vehicle added.');
      }
      setVehicleModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeleteVehicle = async (id) => {
    if (!window.confirm('Delete this vehicle from your fleet?')) return;
    try {
      await api.deleteVehicle(id);
      showToast('Vehicle deleted.');
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const openEditBooking = (b) => {
    setEditingBooking(b);
    setBookingUpdate({
      booking_status: b.booking_status,
      final_fare: b.final_fare ?? '',
      driver_allowance: b.driver_allowance ?? 0,
      other_charges: b.other_charges ?? 0,
      admin_notes: b.admin_notes || '',
    });
  };

  const handleSaveBooking = async (e) => {
    e.preventDefault();
    try {
      await api.updateBooking(editingBooking.id, bookingUpdate);
      setEditingBooking(null);
      showToast('Booking updated successfully.');
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSavePricing = async (e) => {
    e.preventDefault();
    try {
      const res = await api.updatePricing(pricing);
      setPricing(res.pricing);
      showToast('Global pricing settings updated!');
    } catch (err) {
      showToast(err.message);
    }
  };

  if (!admin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200 space-y-5">
          <div className="text-center">
            <div className="w-14 h-14 rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center mx-auto mb-3 shadow-lg">
              <Shield className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-navy-900">
              Admin Dashboard Login
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              LEGEND TRAVELS — Secure Fleet &amp; Booking Portal
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-navy-900">Username</label>
              <input
                type="text"
                required
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                placeholder="admin"
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-900">Password</label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              Sign In to Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {toast && (
        <div className="fixed bottom-20 right-5 z-50 px-5 py-3 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold shadow-2xl border border-gold-400/40 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600">
            LEGEND TRAVELS Management
          </span>
          <h1 className="font-display text-3xl font-bold text-navy-900">Admin Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={logoutAdmin}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <LogOut className="w-4 h-4" /> Logout ({admin.username})
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'bookings', label: 'Bookings', icon: ClipboardList },
          { id: 'vehicles', label: 'Vehicles', icon: Bus },
          { id: 'messages', label: `Messages (${messages.length})`, icon: Users },
          { id: 'pricing', label: 'Pricing Settings', icon: Settings },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              activeTab === t.id
                ? 'bg-navy-900 text-gold-400 shadow'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-gold-400'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Vehicles', value: stats.total_vehicles, icon: Bus, tone: 'navy' },
              { label: 'Registered Customers', value: stats.total_customers, icon: Users, tone: 'navy' },
              { label: 'Total Enquiries', value: stats.total_bookings, icon: ClipboardList, tone: 'navy' },
              { label: 'Pending Bookings', value: stats.pending_bookings, icon: ClipboardList, tone: 'amber' },
              { label: 'Confirmed Bookings', value: stats.confirmed_bookings, icon: CheckCircle2, tone: 'emerald' },
              { label: 'Completed Journeys', value: stats.completed_journeys, icon: CheckCircle2, tone: 'blue' },
              { label: 'Estimated Revenue', value: formatINR(stats.estimated_revenue), icon: DollarSign, tone: 'gold' },
              { label: 'Confirmed Revenue', value: formatINR(stats.confirmed_revenue), icon: DollarSign, tone: 'emerald' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{kpi.label}</span>
                  <kpi.icon className="w-4 h-4 text-gold-600" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-2">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg text-navy-900">Recent Booking Enquiries</h2>
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className="text-xs font-bold text-gold-600 hover:underline"
              >
                Manage All →
              </button>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No booking enquiries yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                    <tr>
                      <th className="px-4 py-3">Ref</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Est. Fare</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.slice(0, 6).map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-navy-900">{b.booking_reference}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{b.customer_name}</div>
                          <div className="text-xs text-slate-500">{b.customer_phone}</div>
                        </td>
                        <td className="px-4 py-3">{b.pickup_location} → {b.destination}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{b.travel_date}</td>
                        <td className="px-4 py-3 font-semibold">{b.estimated_fare ? formatINR(b.estimated_fare) : '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${STATUS_BADGE[b.booking_status] || ''}`}>
                            {b.booking_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOOKINGS MANAGEMENT */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'confirmed', 'completed', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBookingFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase transition ${
                    bookingFilter === st
                      ? 'bg-navy-900 text-gold-400'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                title="From travel date"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                title="To travel date"
              />
              <input
                type="text"
                placeholder="Search ref, name, phone..."
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={loadAll}
                className="px-3 py-1.5 rounded-lg bg-navy-900 text-gold-400 text-xs font-bold"
              >
                Filter
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Route &amp; Trip</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Distance</th>
                  <th className="px-4 py-3">Est. / Final Fare</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-navy-900 whitespace-nowrap">{b.booking_reference}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-navy-900">{b.customer_name}</div>
                      <div className="text-xs text-slate-500">{b.customer_phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{b.pickup_location} → {b.destination}</div>
                      <div className="text-xs text-slate-500">{b.travel_date} • {b.trip_type.replace('_', ' ')} • {b.passengers} pax</div>
                    </td>
                    <td className="px-4 py-3 text-xs">{b.vehicle_type}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{b.distance_km ? `${b.distance_km} KM` : '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div>Est: {b.estimated_fare ? formatINR(b.estimated_fare) : '—'}</div>
                      {b.final_fare != null && (
                        <div className="text-xs font-bold text-emerald-700">Final: {formatINR(b.final_fare)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${STATUS_BADGE[b.booking_status] || ''}`}>
                        {b.booking_status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openEditBooking(b)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-gold-400 text-xs font-bold hover:bg-navy-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-500">
                      No matching bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VEHICLE MANAGEMENT */}
      {activeTab === 'vehicles' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openNewVehicle}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 text-sm font-bold shadow"
            >
              <Plus className="w-4 h-4" /> Add New Vehicle
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {vehicles.map((v) => (
              <div key={v.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <img
                  src={resolveImageUrl(v.image)}
                  alt={v.vehicle_name}
                  className="w-full h-44 object-cover bg-navy-950"
                />
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-gold-600">{v.vehicle_type}</div>
                      <div className="font-bold text-navy-900">{v.vehicle_name}</div>
                    </div>
                    <div className="font-extrabold text-navy-900">₹{v.rate_per_km}/km</div>
                  </div>
                  <div className="text-xs text-slate-500">
                    {v.seating_capacity} Seats • {v.ac_type} •{' '}
                    <span className={v.availability === 'Available' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                      {v.availability}
                    </span>
                  </div>
                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditVehicle(v)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg border border-slate-300 text-xs font-bold text-navy-900 hover:bg-slate-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVehicle(v.id)}
                      className="px-3 py-2 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTACT MESSAGES */}
      {activeTab === 'messages' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-navy-900">Customer Contact Enquiries</h2>
          {messages.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No contact messages yet.</p>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-navy-900">
                      {m.name} <span className="font-normal text-slate-500">• {m.phone}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-gold-100 text-navy-900">
                      {m.subject}
                    </span>
                  </div>
                  <p className="text-slate-700 text-xs sm:text-sm">{m.message}</p>
                  {m.email && <div className="text-xs text-slate-500">{m.email}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PRICING MANAGEMENT */}
      {activeTab === 'pricing' && pricing && (
        <form
          onSubmit={handleSavePricing}
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm max-w-2xl space-y-5"
        >
          <h2 className="font-display text-2xl font-bold text-navy-900">
            Global Pricing Settings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-navy-900">Default Rate per KM (₹)</label>
              <input
                type="number"
                step="0.5"
                value={pricing.default_rate_per_km}
                onChange={(e) => setPricing({ ...pricing, default_rate_per_km: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-900">Driver Allowance (₹)</label>
              <input
                type="number"
                step="10"
                value={pricing.driver_allowance}
                onChange={(e) => setPricing({ ...pricing, driver_allowance: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-900">Other Default Charges (₹)</label>
              <input
                type="number"
                step="10"
                value={pricing.other_charges}
                onChange={(e) => setPricing({ ...pricing, other_charges: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-navy-900">Round Trip Multiplier</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="3"
                value={pricing.round_trip_multiplier}
                onChange={(e) => setPricing({ ...pricing, round_trip_multiplier: e.target.value })}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-navy-900">Toll &amp; Parking Disclaimer Note</label>
            <textarea
              rows={3}
              value={pricing.toll_parking_note}
              onChange={(e) => setPricing({ ...pricing, toll_parking_note: e.target.value })}
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm"
          >
            Save Pricing Settings
          </button>
        </form>
      )}

      {/* VEHICLE MODAL */}
      {vehicleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveVehicle}
            className="bg-white rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-navy-900">
                {editingVehicleId ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h3>
              <button type="button" onClick={() => setVehicleModal(false)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Vehicle Name</label>
                <input
                  required
                  value={vehicleForm.vehicle_name}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Category</label>
                <select
                  value={vehicleForm.vehicle_type}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_type: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Seating Capacity</label>
                <input
                  type="number"
                  required
                  value={vehicleForm.seating_capacity}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, seating_capacity: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">AC Type</label>
                <select
                  value={vehicleForm.ac_type}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, ac_type: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="AC">AC</option>
                  <option value="Non-AC">Non-AC</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Rate per KM (₹)</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={vehicleForm.rate_per_km}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, rate_per_km: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Availability</label>
                <select
                  value={vehicleForm.availability}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, availability: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="Available">Available</option>
                  <option value="Booked">Booked</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Luggage Capacity</label>
                <input
                  value={vehicleForm.luggage_capacity}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, luggage_capacity: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Vehicle Image (Upload or URL)</label>
                <div className="flex gap-2 mt-1">
                  <input
                    value={vehicleForm.image}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, image: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-200">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage ? 'Uploading...' : 'Upload'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Facilities (comma-separated)</label>
                <input
                  value={vehicleForm.facilities}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, facilities: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={vehicleForm.description}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, description: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVehicleModal(false)} className="px-4 py-2 rounded-lg border text-sm">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-navy-900 text-gold-400 font-bold text-sm">Save Vehicle</button>
            </div>
          </form>
        </div>
      )}

      {/* BOOKING MODAL */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBooking}
            className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-navy-900">
                Manage {editingBooking.booking_reference}
              </h3>
              <button type="button" onClick={() => setEditingBooking(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
              <div><strong>Customer:</strong> {editingBooking.customer_name} ({editingBooking.customer_phone})</div>
              <div><strong>Route:</strong> {editingBooking.pickup_location} → {editingBooking.destination}</div>
              <div><strong>Date:</strong> {editingBooking.travel_date} | <strong>Distance:</strong> {editingBooking.distance_km ? `${editingBooking.distance_km} KM` : 'N/A'} | <strong>Est:</strong> {editingBooking.estimated_fare ? formatINR(editingBooking.estimated_fare) : 'N/A'}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="col-span-2">
                <label className="text-xs font-semibold">Booking Status</label>
                <select
                  value={bookingUpdate.booking_status}
                  onChange={(e) => setBookingUpdate({ ...bookingUpdate, booking_status: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Final Confirmed Fare (₹)</label>
                <input
                  type="number"
                  value={bookingUpdate.final_fare}
                  onChange={(e) => setBookingUpdate({ ...bookingUpdate, final_fare: e.target.value })}
                  placeholder="Enter final quote"
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Driver Allowance (₹)</label>
                <input
                  type="number"
                  value={bookingUpdate.driver_allowance}
                  onChange={(e) => setBookingUpdate({ ...bookingUpdate, driver_allowance: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold">Admin Notes (visible in tracking)</label>
                <textarea
                  rows={2}
                  value={bookingUpdate.admin_notes}
                  onChange={(e) => setBookingUpdate({ ...bookingUpdate, admin_notes: e.target.value })}
                  placeholder="Driver name, vehicle number, confirmation details..."
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingBooking(null)} className="px-4 py-2 rounded-lg border text-sm">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-navy-900 text-gold-400 font-bold text-sm">Update Booking</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
