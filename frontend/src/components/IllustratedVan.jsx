export default function IllustratedVan({ className = 'w-full max-w-lg h-auto' }) {
  return (
    <svg
      viewBox="0 0 640 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustrated Legend Travels tourist van in forest green, cream, and citrus"
      className={className}
    >
      {/* Background hills & sun */}
      <circle cx="515" cy="86" r="46" fill="#D9F25A" fillOpacity="0.9" />
      <path d="M0 245 Q130 175 260 225 T540 205 L640 245 L640 310 L0 310 Z" fill="#1D4D37" fillOpacity="0.45" />
      <path d="M0 265 Q180 220 350 260 T640 250 L640 315 L0 315 Z" fill="#143627" fillOpacity="0.7" />
      {/* Road */}
      <rect x="0" y="280" width="640" height="44" rx="8" fill="#0E241A" />
      <line x1="28" y1="302" x2="90" y2="302" stroke="#D9F25A" strokeWidth="4" strokeLinecap="round" strokeDasharray="34 26" />
      <line x1="160" y1="302" x2="610" y2="302" stroke="#D9F25A" strokeWidth="4" strokeLinecap="round" strokeDasharray="34 26" />

      {/* Ground shadow */}
      <ellipse cx="320" cy="285" rx="228" ry="12" fill="#07150E" fillOpacity="0.65" />

      {/* Roof luggage rack */}
      <rect x="130" y="96" width="290" height="10" rx="5" fill="#143627" />
      <rect x="155" y="78" width="68" height="22" rx="6" fill="#D9F25A" stroke="#143627" strokeWidth="3" />
      <rect x="234" y="82" width="54" height="18" rx="5" fill="#F3ECDC" stroke="#143627" strokeWidth="3" />
      <rect x="300" y="76" width="76" height="24" rx="6" fill="#276348" stroke="#143627" strokeWidth="3" />

      {/* Main van body (Cream top, Forest Green lower) */}
      <path
        d="M92 252 V142 C92 118 110 104 134 104 H448 C472 104 494 114 510 134 L548 182 C558 194 562 208 562 222 V252 C562 264 552 272 540 272 H112 C100 272 92 264 92 252 Z"
        fill="#FAF6EC"
        stroke="#0E241A"
        strokeWidth="5"
      />
      {/* Lower forest green stripe */}
      <path
        d="M94 212 H560 V252 C560 262 552 270 540 270 H112 C101 270 94 262 94 252 V212 Z"
        fill="#1D4D37"
      />
      {/* Citrus accent swoosh */}
      <path
        d="M94 202 H554 L560 214 H94 Z"
        fill="#D9F25A"
      />

      {/* Side passenger windows */}
      <rect x="118" y="126" width="74" height="60" rx="10" fill="#143627" stroke="#0E241A" strokeWidth="3" />
      <rect x="206" y="126" width="74" height="60" rx="10" fill="#143627" stroke="#0E241A" strokeWidth="3" />
      <rect x="294" y="126" width="74" height="60" rx="10" fill="#143627" stroke="#0E241A" strokeWidth="3" />
      <rect x="382" y="126" width="60" height="60" rx="10" fill="#143627" stroke="#0E241A" strokeWidth="3" />
      {/* Windshield */}
      <path
        d="M456 126 H494 L536 186 H456 V126 Z"
        fill="#143627"
        stroke="#0E241A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Window shine lines */}
      <line x1="132" y1="136" x2="126" y2="176" stroke="#FAF6EC" strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
      <line x1="220" y1="136" x2="214" y2="176" stroke="#FAF6EC" strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
      <line x1="308" y1="136" x2="302" y2="176" stroke="#FAF6EC" strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
      <line x1="472" y1="136" x2="492" y2="176" stroke="#D9F25A" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />

      {/* Brand label on van side */}
      <text x="195" y="247" fill="#FAF6EC" fontSize="22" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif" letterSpacing="2">
        LEGEND TRAVELS
      </text>
      <text x="196" y="263" fill="#D9F25A" fontSize="10" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" letterSpacing="2.4">
        CUDDALORE • GROUP RENTALS
      </text>

      {/* Headlight */}
      <rect x="536" y="226" width="22" height="14" rx="5" fill="#D9F25A" stroke="#0E241A" strokeWidth="2.5" />
      {/* Tail light */}
      <rect x="96" y="228" width="12" height="22" rx="4" fill="#E85D4A" stroke="#0E241A" strokeWidth="2" />

      {/* Wheels */}
      <circle cx="176" cy="272" r="34" fill="#0E241A" />
      <circle cx="176" cy="272" r="19" fill="#F3ECDC" />
      <circle cx="176" cy="272" r="9" fill="#D9F25A" stroke="#143627" strokeWidth="3" />

      <circle cx="468" cy="272" r="34" fill="#0E241A" />
      <circle cx="468" cy="272" r="19" fill="#F3ECDC" />
      <circle cx="468" cy="272" r="9" fill="#D9F25A" stroke="#143627" strokeWidth="3" />
    </svg>
  );
}
