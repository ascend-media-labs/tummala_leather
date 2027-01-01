import { motion, useReducedMotion } from 'framer-motion';

const OFFSETS = {
  left: { x: -42, y: 0 },
  right: { x: 42, y: 0 },
  top: { x: 0, y: -36 },
  bottom: { x: 0, y: 36 },
};

/**
 * Bidirectional scroll-reveal wrapper using Framer Motion.
 * Animates from left/right/top/bottom whenever the element enters the viewport
 * while scrolling down or scrolling back up.
 */
export default function ScrollReveal({
  children,
  direction = 'bottom',
  delay = 0,
  duration = 0.55,
  className = '',
  amount = 0.12,
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const offset = OFFSETS[direction] || OFFSETS.bottom;

  return (
    <motion.div
      initial={{ opacity: 0, x: offset.x, y: offset.y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: false, amount }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
