import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { createHead, UnheadProvider } from '@unhead/react/client';
import { store } from './app/store.js';
import AppRoutes from './routes/AppRoutes.jsx';
import { useRestoreSessionMutation } from './features/auth/authApi.js';
import { selectIsAuthenticated } from './features/auth/authSlice.js';
import { selectGuestCartItems } from './features/customer/guestCartSlice.js';
import { useMergeGuestCartMutation } from './features/customer/catalogApi.js';

const head = createHead();

function SessionRestorer({ children }) {
  const [restoreSession] = useRestoreSessionMutation();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const guestItems = useSelector(selectGuestCartItems);
  const [mergeGuestCart] = useMergeGuestCartMutation();

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (isAuthenticated && guestItems.length > 0) {
      mergeGuestCart(guestItems);
    }
  }, [isAuthenticated, guestItems, mergeGuestCart]);

  return children;
}

export default function App() {
  return (
    <UnheadProvider head={head}>
      <Provider store={store}>
        <BrowserRouter>
          <SessionRestorer>
            <AppRoutes />
          </SessionRestorer>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#FAF7F2',
                color: '#2C1E16',
                border: '1px solid #EBDCCB',
              },
            }}
          />
        </BrowserRouter>
      </Provider>
    </UnheadProvider>
  );
}
