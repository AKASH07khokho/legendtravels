import { createContext, useContext, useState } from 'react';

const TRANSLATIONS = {
  en: {
    brand: 'LEGEND TRAVELS',
    location: 'Cuddalore, Tamil Nadu',
    navHome: 'Home',
    navFleet: 'Fleet',
    navCalc: 'Fare Estimate',
    navDest: 'Routes',
    navContact: 'Contact',
    navBook: 'Book Enquiry',
    navAccount: 'Account',
    navAdmin: 'Operator',
    heroBadge: 'Cuddalore • Group Vehicle Rentals',
    heroTitle1: 'Your Journey,',
    heroTitle2: 'Our Responsibility',
    heroSubtitle:
      'Safe, reliable 12-seater vans, 17-seater Tempo Travellers, and 21-seater mini buses from Cuddalore across South India.',
    ctaBook: 'Book Your Trip',
    ctaCalc: 'Estimate Fare',
    ctaCall: 'Call Now',
    ctaWhatsApp: 'WhatsApp Draft',
    fleetTitle: 'Our Active Fleet',
    fleetSub: 'Rates are loaded live from our active fleet records.',
    seats: 'Seats',
    perKm: '/km',
    emptyFleet: 'No active vehicle categories are currently configured. Please call the operator.',
    routesTitle: 'Quick Route Shortcuts',
    calcTitle: 'Smart Trip Distance & Fare Estimate',
    pickup: 'Starting Location',
    destination: 'Destination',
    oneWay: 'One Way',
    roundTrip: 'Round Trip',
    estimateNote: 'Tolls, parking, permits, and driver allowance are excluded unless configured.',
    trackTitle: 'Track Enquiry Status',
    statusNote: 'Public tracking shows status and route summary only.',
  },
  ta: {
    brand: 'லெஜெண்ட் டிராவல்ஸ்',
    location: 'கடலூர், தமிழ்நாடு',
    navHome: 'முகப்பு',
    navFleet: 'வாகனங்கள்',
    navCalc: 'கட்டணக் கணிப்பு',
    navDest: 'வழித்தடங்கள்',
    navContact: 'தொடர்பு',
    navBook: 'முன்பதிவு',
    navAccount: 'கணக்கு',
    navAdmin: 'நிர்வாகி',
    heroBadge: 'கடலூர் • குழு வாகன வாடகை',
    heroTitle1: 'உங்கள் பயணம்,',
    heroTitle2: 'எங்கள் பொறுப்பு',
    heroSubtitle:
      'கடலூரில் இருந்து தென்னிந்தியா முழுவதும் 12, 17 மற்றும் 21 இருக்கை சுற்றுலா வாகனங்கள்.',
    ctaBook: 'பயணம் முன்பதிவு',
    ctaCalc: 'கட்டணம் கணிக்க',
    ctaCall: 'அழைக்க',
    ctaWhatsApp: 'வாட்ஸ்அப்',
    fleetTitle: 'நமது வாகனங்கள்',
    fleetSub: 'கட்டணங்கள் நேரடியாக தரவுத்தளத்திலிருந்து பெறப்படுகின்றன.',
    seats: 'இருக்கைகள்',
    perKm: '/கி.மீ',
    emptyFleet: 'தற்போது வாகனங்கள் இல்லை. தயவுசெய்து நிர்வாகியைத் தொடர்பு கொள்ளவும்.',
    routesTitle: 'விரைவு வழித்தடங்கள்',
    calcTitle: 'தூரம் மற்றும் கட்டணக் கணிப்பான்',
    pickup: 'புறப்படும் இடம்',
    destination: 'செல்லும் இடம்',
    oneWay: 'ஒரு வழி',
    roundTrip: 'இரு வழி',
    estimateNote: 'சுங்கச்சாவடி, பார்க்கிங், அனுமதி மற்றும் ஓட்டுநர் படி தனியாக இருக்கும்.',
    trackTitle: 'முன்பதிவு நிலை அறிய',
    statusNote: 'பொது தேடலில் நிலை மற்றும் வழித்தடம் மட்டுமே காட்டப்படும்.',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('lt_lang') || 'en');

  const toggleLang = () => {
    const next = lang === 'en' ? 'ta' : 'en';
    setLang(next);
    localStorage.setItem('lt_lang', next);
    document.documentElement.lang = next;
  };

  const t = (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
