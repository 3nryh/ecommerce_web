import { Outlet, useLocation } from '@tanstack/react-router';
import { CartDrawer } from '../../features/cart/CartDrawer';
import { Toast } from '../ui/Toast';
import { Footer } from './Footer';
import { Header } from './Header';

const AUTH_PATHS = ['/login', '/register', '/contact', '/forgot-password', '/verify-code', '/reset-password'];

export function PublicLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isAuth = AUTH_PATHS.includes(location.pathname);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Header overlay={isHome} />
      <main className={isHome ? 'flex-1' : isAuth ? 'flex-1 pt-16' : location.pathname === '/products' ? 'w-full flex-1 min-w-0 pt-16' : 'mx-auto w-full max-w-6xl flex-1 p-4 pt-16'}>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <Toast />
    </div>
  );
}