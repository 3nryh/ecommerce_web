import { Link } from '@tanstack/react-router';

export function VerifyEmail() {
  const failed = new URLSearchParams(window.location.search).has('error');
  return (
    <div className="py-16 text-center">
      <h1 className="mb-4 text-2xl font-bold">
        {failed ? 'That link did not work' : 'Email verified'}
      </h1>
      <Link to="/login" className="underline">Go to login</Link>
    </div>
  );
}
