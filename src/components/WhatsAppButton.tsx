import { MessageCircle } from 'lucide-react';
import { useStoreSettings } from '../context/StoreSettingsContext';

export function WhatsAppButton() {
  const { settings } = useStoreSettings();
  const cleanNum = (settings.whatsapp_number || '919820145678').replace(/\D/g, '');
  const message = encodeURIComponent(
    'Hello Samruddhi Family Showroom! I would love assistance with your fine jewellery collection.'
  );

  return (
    <a
      href={`https://wa.me/${cleanNum}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="no-print fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 group flex items-center gap-2.5 bg-[#128C4B] hover:bg-[#0e743e] text-white p-3 sm:pl-4 sm:pr-5 sm:py-3 rounded-full shadow-[0_12px_30px_-8px_rgba(18,140,75,0.55)] transition-all duration-300 hover:scale-105"
    >
      <MessageCircle size={20} className="fill-white/15" />
      <span className="hidden md:inline text-xs font-medium uppercase tracking-[0.14em]">
        Concierge
      </span>
    </a>
  );
}
