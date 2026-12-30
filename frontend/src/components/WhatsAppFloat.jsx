import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../services/whatsapp';

export default function WhatsAppFloat() {
  return (
    <a
      href={buildWhatsAppUrl()}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp Enquiry"
      className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 bg-emerald-600 hover:bg-emerald-500 text-white pl-4 pr-5 py-3 rounded-full shadow-2xl shadow-emerald-900/40 transition-all hover:scale-105"
    >
      <MessageCircle className="w-6 h-6 shrink-0" />
      <span className="text-sm font-semibold hidden sm:inline">WhatsApp Enquiry</span>
    </a>
  );
}
