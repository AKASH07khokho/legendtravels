export default function BrandLogo({ light = true, compact = false }) {
  const logoSrc = `${import.meta.env.BASE_URL || '/'}images/legend-logo.png`;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src={logoSrc}
        alt="LEGEND — King of the Travels"
        className={`w-auto object-contain shrink-0 transition-transform duration-300 hover:scale-[1.03] ${
          compact ? 'h-9 sm:h-10' : 'h-10 sm:h-12'
        } ${
          light
            ? 'drop-shadow-[0_1px_6px_rgba(255,255,255,0.22)]'
            : ''
        }`}
      />
    </div>
  );
}
