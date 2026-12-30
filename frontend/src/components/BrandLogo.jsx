import { Bus } from 'lucide-react';

export default function BrandLogo({ light = true, compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-10 h-10 rounded-xl gold-shimmer flex items-center justify-center shadow-lg shadow-gold-500/20 shrink-0">
        <Bus className="w-5 h-5 text-navy-950 stroke-[2.5]" />
      </div>
      <div className="leading-tight">
        <div
          className={`font-display font-bold tracking-wide ${
            compact ? 'text-base' : 'text-lg sm:text-xl'
          } ${light ? 'text-white' : 'text-navy-900'}`}
        >
          LEGEND <span className="text-gold-400">TRAVELS</span>
        </div>
        {!compact && (
          <div className={`text-[10px] tracking-[0.2em] uppercase font-medium ${light ? 'text-gold-200/80' : 'text-slate-500'}`}>
            Cuddalore • Tamil Nadu
          </div>
        )}
      </div>
    </div>
  );
}
