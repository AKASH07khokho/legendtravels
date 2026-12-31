import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, CalendarCheck, Luggage, Sparkles, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';

export default function VehiclesPage() {
  const { lang, t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-gold-600">
          LEGEND TRAVELS
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
          {t('fleetTitle')}
        </h1>
        <p className="text-navy-700 text-sm sm:text-base mt-2">
          {t('fleetSub')}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 bg-cream-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-cream-200">
          <p className="text-navy-900 font-semibold">{t('emptyFleet')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {categories.map((c) => (
            <article
              key={c.id}
              data-category-id={c.id}
              className="bg-white rounded-3xl overflow-hidden border border-cream-200 shadow-sm hover:shadow-xl transition flex flex-col"
            >
              <div className="relative h-56 bg-navy-950 overflow-hidden">
                <img
                  src={`${import.meta.env.BASE_URL}${String(c.image || 'images/legend-main.jpg').replace(/^\/+/, '')}`}
                  alt={lang === 'ta' ? c.name_ta : c.name_en}
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy-950/90 text-gold-400 text-xs font-extrabold">
                  ID: {c.id}
                </span>
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-xl text-navy-900">
                    {lang === 'ta' ? c.name_ta : c.name_en}
                  </h2>
                  <div className="text-right shrink-0">
                    <div className="text-xl font-extrabold text-navy-900">₹{c.rate_per_km}</div>
                    <div className="text-[11px] text-navy-700">{t('perKm')}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-navy-700 mt-3">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-gold-600" /> {c.seating_capacity} {t('seats')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Luggage className="w-3.5 h-3.5 text-gold-600" /> {c.luggage_capacity}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-cream-100 text-navy-900">{c.ac_type}</span>
                </div>

                <p className="text-xs sm:text-sm text-navy-700/80 mt-3 flex-1">
                  {lang === 'ta' ? c.description_ta : c.description_en}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(c.facilities || []).map((fac) => (
                    <span
                      key={fac}
                      className="text-[11px] px-2.5 py-0.5 rounded-full bg-gold-100 text-navy-900 font-semibold inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 text-gold-600" /> {fac}
                    </span>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-cream-200 grid grid-cols-2 gap-2.5">
                  <Link
                    to={`/calculator?category_id=${encodeURIComponent(c.id)}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-navy-900/20 text-navy-900 text-xs font-bold"
                  >
                    <Calculator className="w-3.5 h-3.5" /> {t('ctaCalc')}
                  </Link>
                  <Link
                    to={`/book?category_id=${encodeURIComponent(c.id)}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy-900 text-gold-400 text-xs font-extrabold"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" /> {t('ctaBook')}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
