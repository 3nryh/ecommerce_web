import { useContact } from '../../lib/contact';

export const WhatsAppButton = () => {
  const { data } = useContact();
  if (!data) return null;

  return (
    <a href={data.whatsappUrl} target="_blank" rel="noopener noreferrer" className="fixed bottom-6 right-6 z-40 rounded-full bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-xl">
      Chat
    </a>
  );
};