import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Globe, Menu, Phone, Shield, User, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { BUSINESS_PHONE } from '../services/whatsapp';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { customer } = useAuth();
  const { lang, toggleLang, t } = useLanguage();

  const navItems = [
    { to: '/', label: t('navHome') },
    { to: '/vehicles', label: t('navFleet') },
    { to: '/calculator', label: t('navCalc') },
    { to: '/destinations', label: t('navDest') },
    { to: '/contact', label: t('navContact') },
    { to: '/book', label: t('navBook') },
  ];

  return (
    <header className="sticky top-0 z-50 bg-navy-950/95 backdrop-blur-md border-b border-gold-400/25 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-[72px] gap-2">
          <Link to="/" onClick={() => setOpen(false)} aria-label="Legend Travels Home">
            <BrandLogo light />
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    isActive
                      ? 'text-gold-400 bg-navy-800'
                      : 'text-cream-50/90 hover:text-gold-300 hover:bg-navy-800/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language between English and Tamil"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold border border-gold-400/40 text-gold-300 hover:bg-navy-800 transition"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'en' ? 'தமிழ்' : 'English'}
            </button>
            <a
              href={`tel:${BUSINESS_PHONE}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-cream-50 border border-white/20 hover:bg-navy-800 transition"
            >
              <Phone className="w-3.5 h-3.5 text-gold-400" />
              {BUSINESS_PHONE}
            </a>
            <Link
              to="/account"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-cream-50 hover:bg-navy-800 transition"
            >
              <User className="w-3.5 h-3.5" />
              <span>{customer ? customer.name.split(' ')[0] : t('navAccount')}</span>
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold text-navy-950 bg-gold-400 hover:bg-gold-300 transition"
            >
              <Shield className="w-3.5 h-3.5" />
              {t('navAdmin')}
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="px-2.5 py-1.5 rounded-lg border border-gold-400/40 text-gold-300 text-xs font-bold"
            >
              {lang === 'en' ? 'தமிழ்' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="p-2 rounded-lg text-cream-50 hover:bg-navy-800 transition"
              aria-expanded={open}
              aria-label="Toggle navigation menu"
            >
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav aria-label="Mobile navigation" className="lg:hidden bg-navy-900 border-t border-gold-400/20 px-4 pt-3 pb-5 space-y-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-navy-800 text-gold-400' : 'text-cream-50 hover:bg-navy-800'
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
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-navy-800 text-cream-50 text-sm font-semibold"
            >
              <User className="w-4 h-4" /> {t('navAccount')}
            </Link>
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-gold-400 text-navy-950 text-sm font-extrabold"
            >
              <Shield className="w-4 h-4" /> {t('navAdmin')}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
