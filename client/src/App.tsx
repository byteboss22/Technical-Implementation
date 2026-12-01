import { Link, Outlet, Route, Routes, useMatch } from 'react-router-dom';
import { SITE_NAME } from './lib/page';
import { DEBOUNCE_MS, ListingsPage } from './pages/ListingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PropertyPage } from './pages/PropertyPage';

export { DEBOUNCE_MS, describeResults } from './pages/ListingsPage';

/** Wrap in <BrowserRouter> (main.tsx) or a test router. */
export default function App({ debounceMs = DEBOUNCE_MS }: { debounceMs?: number }) {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ListingsPage debounceMs={debounceMs} />} />
        <Route path="properties/:id" element={<PropertyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function Layout() {
  const onListings = useMatch('/') !== null;
  return (
    <>
      {/* Skip link text always matches where it lands. */}
      <a
        href={onListings ? '#listings-heading' : '#main-heading'}
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
      >
        {onListings ? 'Skip to listings' : 'Skip to main content'}
      </a>

      <header className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-4">
          {/* The site name is the page's h1 on the home page; elsewhere the page title is. */}
          {onListings ? (
            <h1 className="text-2xl font-bold">{SITE_NAME}</h1>
          ) : (
            <Link
              to="/"
              className="inline-flex min-h-target items-center text-2xl font-bold text-ink hover:underline"
            >
              {SITE_NAME}
            </Link>
          )}
        </div>
      </header>

      <Outlet />
    </>
  );
}
