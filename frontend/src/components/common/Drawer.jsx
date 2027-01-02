import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useBackToClose } from '../../utils/useBackToClose.js';

export default function Drawer({
  open,
  onClose,
  title,
  side = 'right',
  borderless = false,
  children,
  footer,
}) {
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

  const offset = side === 'left' ? '-100%' : '100%';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-espresso-900/40 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={prefersReduced ? { x: 0 } : { x: offset }}
            animate={{ x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: offset }}
            transition={{ type: 'tween', duration: prefersReduced ? 0 : 0.25 }}
            className={`relative z-10 flex h-full w-full flex-col bg-ivory-50 shadow-soft ${
              side === 'left' ? 'mr-auto max-w-[330px]' : 'ml-auto max-w-md'
            } ${borderless ? '' : side === 'left' ? 'border-r border-beige-200' : 'border-l border-beige-200'}`}
          >
            <div className={`flex items-center justify-between px-5 py-4 ${borderless ? '' : 'border-b border-beige-200'}`}>
              <h2 className="font-serif text-xl font-semibold text-espresso-900">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-espresso-700 hover:bg-beige-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={`flex-1 overflow-y-auto ${borderless ? 'bg-[#FAF8F5] p-3 sm:p-5' : 'p-5'}`}>{children}</div>
            {footer && <div className={borderless ? 'p-5' : 'border-t border-beige-200 bg-ivory-100 p-5'}>{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
