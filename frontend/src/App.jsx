import { Component, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { createHead, UnheadProvider } from '@unhead/react/client';
import { store } from './app/store.js';
import AppRoutes from './routes/AppRoutes.jsx';
import { useRestoreSessionMutation } from './features/auth/authApi.js';
import { selectIsAuthenticated } from './features/auth/authSlice.js';
import { selectGuestCartItems } from './features/customer/guestCartSlice.js';
import { useMergeGuestCartMutation } from './features/customer/catalogApi.js';
import RealtimeSync from './components/RealtimeSync.jsx';

const head = createHead();

function isChunkLoadError(error) {
  const msg = String(error?.message || error || '');
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    msg
  );
}

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error) && typeof window !== 'undefined') {
      const reloaded = window.sessionStorage.getItem('tummala_chunk_reload');
      if (!reloaded) {
        window.sessionStorage.setItem('tummala_chunk_reload', '1');
        window.location.reload();
      }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-ivory-100 px-4 text-center text-espresso-900">
          <p className="font-serif text-2xl font-semibold">Refreshing Storefront...</p>
          <p className="mt-2 max-w-md text-sm text-espresso-700">
            A new version was just published or a network hiccup occurred. Click below to reload.
          </p>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.sessionStorage.removeItem('tummala_chunk_reload');
                window.location.reload();
              }
            }}
            className="mt-5 rounded-full bg-espresso-900 px-6 py-2.5 text-xs font-medium uppercase tracking-wider text-ivory-50 hover:bg-leather-800"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function SessionRestorer({ children }) {
  const [restoreSession] = useRestoreSessionMutation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const guestItems = useSelector(selectGuestCartItems);
  const [mergeGuestCart] = useMergeGuestCartMutation();

  useEffect(() => {
    restoreSession();
    if (typeof window === 'undefined') return undefined;
    // Clear one-shot chunk reload guard once app boots cleanly
    window.sessionStorage.removeItem('tummala_chunk_reload');
    const handlePreloadError = () => {
      const reloaded = window.sessionStorage.getItem('tummala_chunk_reload');
      if (!reloaded) {
        window.sessionStorage.setItem('tummala_chunk_reload', '1');
        window.location.reload();
      }
    };
    window.addEventListener('vite:preloadError', handlePreloadError);
    return () => window.removeEventListener('vite:preloadError', handlePreloadError);
  }, [restoreSession]);

  useEffect(() => {
    if (isAuthenticated && guestItems.length > 0) {
      mergeGuestCart(guestItems);
    }
  }, [isAuthenticated, guestItems, mergeGuestCart]);

  return children;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, [pathname, search]);

  return null;
}

export default function App() {
  return (
    <UnheadProvider head={head}>
      <Provider store={store}>
        <BrowserRouter>
          <ScrollToTop />
          <RealtimeSync />
          <RouteErrorBoundary>
            <SessionRestorer>
              <AppRoutes />
            </SessionRestorer>
          </RouteErrorBoundary>
          <Toaster
            position="bottom-center"
            containerStyle={{ bottom: 20 }}
            toastOptions={{
              duration: 2500,
              iconTheme: { primary: '#010101', secondary: '#ffffff' },
              style: {
                background: '#ffffff',
                color: '#010101',
                border: '1px solid #010101',
                fontSize: '13px',
              },
            }}
          />
        </BrowserRouter>
      </Provider>
    </UnheadProvider>
  );
}
