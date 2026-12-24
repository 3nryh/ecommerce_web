import { Outlet, useLocation } from '@tanstack/react-router';
import { CartDrawer } from '../../features/cart/CartDrawer';
import { QuickView } from '../../features/catalog/QuickView';
import { Toast } from '../ui/Toast';
import { Footer } from './Footer';
import { Header } from './Header';
import { WhatsAppButton } from './WhatsAppButton';

export function PublicLayout() {
  const isHome = useLocation().pathname === '/';
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Header />
      <main className={isHome ? 'flex-1' : 'mx-auto w-full max-w-6xl flex-1 p-4'}>
        <Outlet />
      </main>
      <Footer />
      <WhatsAppButton />
      <QuickView />
      <CartDrawer />
      <Toast />
    </div>
  );
}
