import { Outlet } from '@tanstack/react-router';
import { Footer } from './Footer';
import { Header } from './Header';

export const PublicLayout = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="mx-auto w-full max-w-6xl flex-1 p-4">
      <Outlet />
    </main>
    <Footer />
  </div>
);
