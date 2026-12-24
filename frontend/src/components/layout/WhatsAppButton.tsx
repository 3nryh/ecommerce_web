export const WHATSAPP_URL = 'https://wa.me/2349069390052';

export const WhatsAppButton = () => (
  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="fixed bottom-6 right-6 z-40 rounded-full bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-xl">
    Chat
  </a>
);
