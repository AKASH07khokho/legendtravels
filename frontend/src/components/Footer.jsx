import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { BUSINESS_PHONE, buildWhatsAppUrl } from '../services/whatsapp';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-gold-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <BrandLogo light />
            <p className="text-sm text-slate-400 leading-relaxed">
              &ldquo;Your Journey, Our Responsibility.&rdquo; Premium Tourist Van, Tempo Traveller, Mini Bus, and Tourist Bus rentals across South India.
            </p>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-gold-400 transition">Home</Link></li>
              <li><Link to="/vehicles" className="hover:text-gold-400 transition">Our Fleet</Link></li>
              <li><Link to="/calculator" className="hover:text-gold-400 transition">Distance &amp; Fare Calculator</Link></li>
              <li><Link to="/destinations" className="hover:text-gold-400 transition">Popular Destinations</Link></li>
              <li><Link to="/contact" className="hover:text-gold-400 transition">Contact Us</Link></li>
              <li><Link to="/book" className="hover:text-gold-400 transition">Online Booking</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Our Vehicles</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>12 Seater Tourist Van</li>
              <li>17 Seater Tempo Traveller</li>
              <li>21 Seater Tempo Traveller</li>
              <li>Luxury Mini Bus (AC)</li>
              <li>Premium Tourist Bus (AC)</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contact Us</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                <span>Cuddalore, Tamil Nadu, India</span>
              </li>
              <li>
                <a href={`tel:${BUSINESS_PHONE}`} className="flex items-center gap-2.5 hover:text-gold-400 transition">
                  <Phone className="w-4 h-4 text-gold-400 shrink-0" />
                  <span className="font-semibold text-white">{BUSINESS_PHONE}</span>
                </a>
              </li>
              <li>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Enquiry
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} LEGEND TRAVELS, Cuddalore. All rights reserved.</p>
          <p>Default Tourist Vehicle Rate: ₹16/km (Estimates exclude tolls, parking &amp; driver allowance unless specified)</p>
        </div>
      </div>
    </footer>
  );
}
