import { useContact } from '../../lib/contact';

export const Footer = () => {
  const { data } = useContact();

  return (
    <footer className="bg-[#2d3442] px-5 py-10 text-center text-sm text-[#b0b8cc]">
      <p className="font-black tracking-widest text-white">HBstudio</p>
      {data && <p>{data.phone} · Lagos, Nigeria</p>}
      <p className="mt-4 text-xs">© {new Date().getFullYear()} HBstudio. All rights reserved.</p>
    </footer>
  );
};