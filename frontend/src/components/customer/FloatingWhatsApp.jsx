import { MessageCircle } from 'lucide-react';
import Tooltip from '../common/Tooltip.jsx';
import { useGetHomepageDataQuery } from '../../features/customer/storefrontApi.js';

export default function FloatingWhatsApp() {
  const { data } = useGetHomepageDataQuery();
  const settings = data?.data?.settings;
  const rawNumber =
    settings?.socialLinks?.whatsappNumber ||
    settings?.whatsappNumber ||
    import.meta.env.VITE_WHATSAPP_NUMBER ||
    '';
  const cleanNumber = rawNumber.replace(/\D/g, '');
  const href = cleanNumber
    ? `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
        'Hello Tummala Group, I would like assistance with a leather product.'
      )}`
    : 'https://wa.me/';

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <Tooltip content="Chat on WhatsApp">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Tummala Group on WhatsApp"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-leather-600 text-ivory-50 shadow-card transition-transform duration-200 hover:scale-105 hover:bg-leather-700"
        >
          <MessageCircle className="h-5 w-5" />
        </a>
      </Tooltip>
    </div>
  );
}
