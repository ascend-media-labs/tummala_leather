import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useBackToClose } from '../../utils/useBackToClose.js';

export default function Dialog({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
  const prefersReduced = useReducedMotion();
  useBackToClose(open, onClose);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-espresso-900/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: prefersReduced ? 0 : 0.2 }}
            className={`relative z-10 w-full ${maxWidth} rounded-2xl border border-beige-200 bg-ivory-50 p-6 shadow-soft`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                {title && <h2 className="text-xl font-semibold text-espresso-900">{title}</h2>}
                {description && <p className="mt-1 text-sm text-espresso-700">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
