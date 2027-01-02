import whatsappIcon from '../../assets/whatsapp-icon.svg';
import Tooltip from '../common/Tooltip.jsx';
import { useGetHomepageDataQuery } from '../../features/customer/storefrontApi.js';

export default function FloatingWhatsApp({ inlineOnMobile = false }) {
  const { data } = useGetHomepageDataQuery();
  const settings = data?.data?.settings;
  const rawNumber =
    settings?.socialLinks?.whatsappNumber ||
    settings?.whatsappNumber ||
    import.meta.env.VITE_WHATSAPP_NUMBER ||
    '';
  const cleanNumber = rawNumber.replace(/\D/g, '');
  const prefillText = encodeURIComponent(
    'Hello Tummala Group, I would like assistance with a leather product.'
  );
  const href = cleanNumber
    ? `https://wa.me/${cleanNumber}?text=${prefillText}`
    : `https://wa.me/?text=${prefillText}`;

  return (
    <div className={inlineOnMobile ? 'flex justify-end px-4 pb-4 sm:fixed sm:bottom-5 sm:right-5 sm:z-40 sm:p-0' : 'fixed bottom-5 right-5 z-40'}>
      <Tooltip content="Chat on WhatsApp">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Tummala Group on WhatsApp"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-card ring-1 ring-[#E6D9CA] transition-transform duration-200 hover:scale-105"
        >
          <img src={whatsappIcon} alt="WhatsApp" className="h-7 w-7 object-contain" />
        </a>
      </Tooltip>
    </div>
  );
}
