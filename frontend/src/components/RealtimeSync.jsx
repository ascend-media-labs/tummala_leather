import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { baseApi } from '../app/baseApi.js';
import { selectCurrentUser } from '../features/auth/authSlice.js';

const ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'order_manager',
  'product_manager',
  'inventory_manager',
  'finance_manager',
  'support_manager',
]);

function getSocketOrigin() {
  const apiBase = import.meta.env.VITE_API_BASE_URL || '';
  if (apiBase.startsWith('http://') || apiBase.startsWith('https://')) {
    try {
      return new URL(apiBase).origin;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export default function RealtimeSync() {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const socketRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const socket = io(getSocketOrigin(), {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1500,
      reconnectionDelayMax: 10000,
    });
    socketRef.current = socket;

    const handleSync = (payload) => {
      const tags =
        Array.isArray(payload?.tags) && payload.tags.length > 0
          ? payload.tags
          : ['Storefront', 'Product', 'Category', 'Banner'];
      dispatch(baseApi.util.invalidateTags(tags));
    };

    const handleOrderEvent = () => {
      dispatch(baseApi.util.invalidateTags(['Order', 'Analytics']));
    };

    socket.on('storefront:sync', handleSync);
    socket.on('order:created', handleOrderEvent);
    socket.on('order:updated', handleOrderEvent);

    return () => {
      socket.off('storefront:sync', handleSync);
      socket.off('order:created', handleOrderEvent);
      socket.off('order:updated', handleOrderEvent);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [dispatch]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !user?.role) return;
    if (ADMIN_ROLES.has(user.role)) {
      if (socket.connected) {
        socket.emit('join:admin');
      } else {
        socket.once('connect', () => socket.emit('join:admin'));
      }
    }
  }, [user?.role]);

  return null;
}
