import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, LogOut, User } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../services/whatsapp';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

export default function AccountPage() {
  const { customer, setCustomer, loginCustomer, registerCustomer, logoutCustomer } = useAuth();
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' });
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    if (customer) {
      api.getMyBookings().then((res) => setBookings(res.bookings || [])).catch(() => {});
    }
  }, [customer]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginCustomer(form.email, form.password);
      } else {
        await registerCustomer(form);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      const res = await api.updateCustomerProfile({ name: customer.name, phone: customer.phone });
      setCustomer(res.user);
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileMsg(err.message);
    }
  };

  if (!customer) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl p-7 shadow-xl border border-slate-200 space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-navy-900 text-gold-400 flex items-center justify-center mx-auto mb-3">
              <User className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-navy-900">
              {mode === 'login' ? 'Customer Login' : 'Create Customer Account'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              View your booking history and track live statuses
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
                />
              </>
            )}
            <input
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="Password (min 6 characters)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-gold-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Register'}
            </button>
          </form>

          <div className="text-center text-xs text-slate-600">
            {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="font-bold text-navy-900 underline"
            >
              {mode === 'login' ? 'Register here' : 'Sign in'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            Welcome, {customer.name}
          </h1>
          <p className="text-sm text-slate-500">{customer.email} • {customer.phone}</p>
        </div>
        <button
          type="button"
          onClick={logoutCustomer}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleProfileUpdate}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit"
        >
          <h2 className="font-bold text-navy-900 text-lg">My Profile</h2>
          <div>
            <label className="text-xs font-semibold text-slate-600">Full Name</label>
            <input
              type="text"
              value={customer.name}
              onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Mobile Number</label>
            <input
              type="tel"
              value={customer.phone}
              onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-navy-900 text-gold-400 font-bold text-sm"
          >
            Save Changes
          </button>
          {profileMsg && <p className="text-xs text-emerald-700 font-medium">{profileMsg}</p>}
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-navy-900 text-lg">Booking History</h2>
            <Link to="/book" className="text-xs font-bold text-gold-600 hover:underline">
              + New Booking
            </Link>
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No bookings yet. Plan your next journey with LEGEND TRAVELS!
            </p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900">{b.booking_reference}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${STATUS_BADGE[b.booking_status] || ''}`}>
                      {b.booking_status}
                    </span>
                  </div>
                  <div className="font-medium text-slate-800">
                    {b.pickup_location} → {b.destination}
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Date: {b.travel_date}</span>
                    <span>Vehicle: {b.vehicle_type}</span>
                    <span>Est: {b.estimated_fare ? formatINR(b.estimated_fare) : 'Manual quote'}</span>
                    {b.final_fare != null && (
                      <span className="text-emerald-700 font-bold">Final: {formatINR(b.final_fare)}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
