import { Bus } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function BrandLogo({ light = true, compact = false }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-10 h-10 rounded-xl citrus-shimmer flex items-center justify-center shadow-lg shrink-0">
        <Bus className="w-5 h-5 text-navy-950 stroke-[2.5]" />
      </div>
      <div className="leading-tight">
        <div
          className={`font-display font-bold tracking-wide ${
            compact ? 'text-base' : 'text-lg sm:text-xl'
          } ${light ? 'text-cream-50' : 'text-navy-900'}`}
        >
          {t('brand')}
        </div>
        {!compact && (
          <div className={`text-[10px] tracking-[0.18em] uppercase font-semibold ${light ? 'text-gold-400/90' : 'text-navy-700'}`}>
            {t('location')}
          </div>
        )}
      </div>
    </div>
  );
}
