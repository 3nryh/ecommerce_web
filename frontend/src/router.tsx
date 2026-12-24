import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { PublicLayout } from './components/layout/PublicLayout';
import { MockCheckout } from './features/billing/MockCheckout';
import { PaymentResult } from './features/billing/PaymentResult';
import { CheckoutForm } from './features/cart/CheckoutForm';
import { Catalog } from './routes/public/Catalog';
import { Home } from './routes/public/Home';
import { ForgotPassword } from './routes/public/ForgotPassword';
import { Login } from './routes/public/Login';
import { ProductDetail } from './routes/public/ProductDetail';
import { Register } from './routes/public/Register';
import { ResetPassword } from './routes/public/ResetPassword';
import { VerifyEmail } from './routes/public/VerifyEmail';

const root = createRootRoute({ component: PublicLayout });
const page = <T extends string>(path: T, component: () => JSX.Element) =>
  createRoute({ getParentRoute: () => root, path, component });

export const router = createRouter({
  routeTree: root.addChildren([
    page('/', Home),
    page('/products', Catalog),
    page('/checkout', CheckoutForm),
    page('/checkout/mock', MockCheckout),
    page('/checkout/result', PaymentResult),
    page('/products/$slug', ProductDetail),
    page('/login', Login),
    page('/register', Register),
    page('/forgot-password', ForgotPassword),
    page('/reset-password', ResetPassword),
    page('/verify-email', VerifyEmail),
  ]),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
