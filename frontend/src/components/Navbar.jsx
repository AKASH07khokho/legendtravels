import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Phone, Shield, User, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { BUSINESS_PHONE } from '../services/whatsapp';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/vehicles', label: 'Fleet' },
  { to: '/calculator', label: 'Fare Calculator' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/contact', label: 'Contact' },
  { to: '/book', label: 'Book Now' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { customer, admin } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-navy-950/95 backdrop-blur-md border-b border-gold-500/20 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-[72px]">
          <Link to="/" onClick={() => setOpen(false)}>
            <BrandLogo light />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'text-gold-400 bg-navy-800/80'
                      : 'text-slate-200 hover:text-gold-300 hover:bg-navy-800/50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <a
              href={`tel:${BUSINESS_PHONE}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-gold-300 border border-gold-500/40 hover:bg-gold-500/10 transition"
            >
              <Phone className="w-4 h-4" />
              {BUSINESS_PHONE}
            </a>
            <Link
              to="/account"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-navy-800 transition"
              title="Customer Account"
            >
              <User className="w-4 h-4" />
              <span>{customer ? customer.name.split(' ')[0] : 'Account'}</span>
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-navy-950 bg-gold-400 hover:bg-gold-300 transition shadow-sm"
              title="Admin Dashboard"
            >
              <Shield className="w-4 h-4" />
              <span>{admin ? 'Admin' : 'Admin'}</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-navy-800 transition"
            aria-label="Toggle navigation"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-navy-900 border-t border-gold-500/20 px-4 pt-3 pb-5 space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-navy-800 text-gold-400'
                    : 'text-slate-200 hover:bg-navy-800'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2">
            <Link
              to="/account"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-navy-800 text-white text-sm font-medium"
            >
              <User className="w-4 h-4" /> Account
            </Link>
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-gold-400 text-navy-950 text-sm font-semibold"
            >
              <Shield className="w-4 h-4" /> Admin
            </Link>
          </div>
          <a
            href={`tel:${BUSINESS_PHONE}`}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg border border-gold-500/40 text-gold-300 text-sm font-semibold"
          >
            <Phone className="w-4 h-4" /> Call {BUSINESS_PHONE}
          </a>
        </div>
      )}
    </header>
  );
}
