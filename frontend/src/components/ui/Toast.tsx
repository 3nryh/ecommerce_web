import { useUi } from '../../store/ui';

export function Toast() {
  const toast = useUi((s) => s.toast);
  if (!toast) return null;
  return <p role="status" className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#333a4a] px-4 py-2 text-sm text-white">{toast}</p>;
}
