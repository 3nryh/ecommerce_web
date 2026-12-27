import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router';
import { useAccountHydration } from './hooks/useAccountHydration';
import { PublicLayout } from './components/layout/PublicLayout';
import { MockCheckout } from './features/billing/MockCheckout';
import { PaymentResult } from './features/billing/PaymentResult';
import { CheckoutForm } from './features/cart/CheckoutForm';
import { MemberLayout } from './components/layout/MemberLayout';
import { Dashboard } from './routes/member/Dashboard';
import { Profile } from './routes/member/Profile';
import { Addresses } from './routes/member/Addresses';
import { Orders } from './routes/member/Orders';
import { OrderDetail } from './routes/member/OrderDetail';
import { Wishlist } from './routes/member/Wishlist';
import { Messages } from './routes/member/Messages';
import { Admin as AdminIndex } from './routes/admin/Index';
import { AdminOrders } from './routes/admin/Orders';
import { AdminMessages } from './routes/admin/Messages';
import { AdminProducts } from './routes/admin/Products';
import { Catalog } from './routes/public/Catalog';
import { Home } from './routes/public/Home';
import { ForgotPassword } from './routes/public/ForgotPassword';
import { Login } from './routes/public/Login';
import { ProductDetail } from './routes/public/ProductDetail';
import { Register } from './routes/public/Register';
import { ResetPassword } from './routes/public/ResetPassword';
import { VerifyCode } from './routes/public/VerifyCode';
import { VerifyEmail } from './routes/public/VerifyEmail';
import { Contact } from './routes/public/Contact';

const root = createRootRoute({
  component: () => {
    useAccountHydration();
    return <PublicLayout />;
  },
});
const page = <T extends string>(path: T, component: () => JSX.Element) =>
  createRoute({ getParentRoute: () => root, path, component });

const guard = () => {
  if (!localStorage.getItem('hb_token')) throw redirect({ to: '/login' });
};

const member = createRoute({ getParentRoute: () => root, id: 'member', component: MemberLayout, beforeLoad: guard });
const checkoutRoute = createRoute({ getParentRoute: () => root, path: '/checkout', component: CheckoutForm, beforeLoad: guard });
const account = <T extends string>(path: T, component: () => JSX.Element) =>
  createRoute({ getParentRoute: () => member, path, component });

export const router = createRouter({
  routeTree: root.addChildren([
    page('/', Home),
    page('/products', Catalog),
    checkoutRoute,
    page('/checkout/mock', MockCheckout),
    page('/checkout/result', PaymentResult),
    page('/products/$slug', ProductDetail),
    page('/login', Login),
    page('/register', Register),
    page('/contact', Contact),
    page('/forgot-password', ForgotPassword),
    page('/verify-code', VerifyCode),
    page('/reset-password', ResetPassword),
    page('/verify-email', VerifyEmail),
    member.addChildren([
      account('/account', Dashboard),
      account('/account/profile', Profile),
      account('/account/addresses', Addresses),
      account('/account/orders', Orders),
      account('/account/orders/$id', OrderDetail),
      account('/account/wishlist', Wishlist),
      account('/account/messages', Messages),
    ]),
    page('/admin', AdminIndex),
    page('/admin/products', AdminProducts),
    page('/admin/orders', AdminOrders),
    page('/admin/messages', AdminMessages),
  ]),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
