import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useFocusOnNavigate, usePageTitle } from '../lib/page';

export function NotFoundPage() {
  usePageTitle('Page not found');
  const headingRef = useRef<HTMLHeadingElement>(null);
  useFocusOnNavigate(headingRef);
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-10">
      <h1 id="main-heading" ref={headingRef} tabIndex={-1} className="text-3xl font-bold">
        Page not found
      </h1>
      <p className="mt-2 text-muted">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link
        to="/"
        className="mt-4 inline-flex min-h-target items-center font-medium text-brand underline underline-offset-2 hover:text-brand-hover"
      >
        Browse homes for sale
      </Link>
    </main>
  );
}
