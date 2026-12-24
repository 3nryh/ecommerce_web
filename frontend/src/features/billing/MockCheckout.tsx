import { Button } from '../../components/ui/Button';

export function MockCheckout() {
  const query = window.location.search;
  return (
    <div className="mx-auto max-w-sm space-y-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Test payment</h1>
      <p className="text-gray-600">No real money moves.</p>
      <Button onClick={() => window.location.assign(`/checkout/result${query}`)}>Pay (test)</Button>
    </div>
  );
}
