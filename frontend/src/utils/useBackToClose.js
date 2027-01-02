import { useEffect, useRef } from 'react';

let overlaySeq = 0;

/**
 * Integrates an open overlay (drawer/dialog) with browser history so pressing
 * the mobile Back button closes the overlay instead of exiting the site.
 */
export function useBackToClose(open, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const activeIdRef = useRef(null);
  const pushedHrefRef = useRef('');

  useEffect(() => {
    if (!open) return undefined;

    const id = ++overlaySeq;
    activeIdRef.current = id;
    pushedHrefRef.current = window.location.href;

    try {
      window.history.pushState(
        { ...(window.history.state || {}), __tgOverlay: id },
        ''
      );
    } catch {
      activeIdRef.current = null;
      return undefined;
    }

    const handlePopState = () => {
      if (activeIdRef.current === id && window.history.state?.__tgOverlay !== id) {
        activeIdRef.current = null;
        onCloseRef.current?.();
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      const pendingId = activeIdRef.current;
      const pushedHref = pushedHrefRef.current;
      activeIdRef.current = null;

      if (pendingId === id) {
        // Defer one frame so any Link/navigate() triggered alongside onClose() settles first.
        requestAnimationFrame(() => {
          if (
            window.location.href === pushedHref &&
            window.history.state?.__tgOverlay === id
          ) {
            window.history.back();
          }
        });
      }
    };
  }, [open]);
}
