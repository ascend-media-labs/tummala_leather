import { motion } from 'framer-motion';

/**
 * Renders realistic, borderless items (laptop, books, cards, currency notes, etc.)
 * that visibly slide into and out of the real leather product photo when it opens at center.
 */
export default function ProductInsertAnimation({ categorySlug, shapePreset, isOpen, reducedMotion }) {
  const key = shapePreset || categorySlug || 'handbag';
  if (reducedMotion) return null;

  // 1. WALLET: Crisp currency notes & luxury cards sliding into the wallet
  if (key === 'wallet' || categorySlug === 'wallets-cardholders') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[6%] z-10 flex h-[48%] items-end justify-center overflow-hidden"
      >
        <div className="relative flex items-end justify-center gap-2">
          {/* Currency notes sliding down into top cash pocket */}
          <motion.div
            initial={false}
            animate={isOpen ? { y: 4, opacity: 1, rotate: -6 } : { y: 58, opacity: 0, rotate: -2 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.08 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="h-16 w-28 rounded-sm border border-[#5B7558]/60 bg-gradient-to-br from-[#9BB897] via-[#83A17F] to-[#6B8867] p-1.5 shadow-lg sm:h-20 sm:w-32"
          >
            <div className="flex h-full w-full items-start justify-between rounded-sm border border-ivory-50/35 px-1.5 py-1">
              <span className="font-serif text-[10px] font-bold text-ivory-50/90">₹500</span>
              <span className="h-3 w-3 rounded-full border border-ivory-50/40" />
            </div>
          </motion.div>

          {/* Embossed dark & gold cards sliding into card slots */}
          <motion.div
            initial={false}
            animate={isOpen ? { y: 10, opacity: 1, rotate: 5 } : { y: 58, opacity: 0, rotate: 1 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.16 : 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="h-14 w-24 rounded-md border border-[#D8B467]/70 bg-gradient-to-br from-[#2E2724] via-[#1C1816] to-[#3B302A] p-2 shadow-xl sm:h-16 sm:w-28"
          >
            <div className="h-2.5 w-4 rounded-[2px] bg-gradient-to-br from-[#E7C983] to-[#B68D3E]" />
            <div className="mt-4 h-1 w-14 rounded-full bg-ivory-100/35" />
          </motion.div>

          <motion.div
            initial={false}
            animate={isOpen ? { y: 14, opacity: 1, rotate: 12 } : { y: 58, opacity: 0, rotate: 4 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.22 : 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="-ml-10 h-14 w-24 rounded-md border border-ivory-100/40 bg-gradient-to-br from-[#D8B467] to-[#A68036] p-2 shadow-lg sm:h-16 sm:w-28"
          >
            <div className="h-2.5 w-4 rounded-[2px] bg-ivory-50/60" />
          </motion.div>
        </div>
      </div>
    );
  }

  // 2. BACKPACK & LAPTOP BAG: Sleek silver laptop & hardcover books sliding into top zip opening
  if (
    key === 'backpack' ||
    key === 'laptop_bag' ||
    categorySlug === 'leather-backpacks' ||
    categorySlug === 'laptop-bags'
  ) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[2%] z-10 flex h-[44%] items-end justify-center overflow-hidden"
      >
        <div className="relative flex items-end justify-center">
          {/* Sleek brushed-silver laptop sliding into padded compartment */}
          <motion.div
            initial={false}
            animate={isOpen ? { y: 12, opacity: 1, rotate: -5 } : { y: 84, opacity: 0, rotate: 0 }}
            transition={{ duration: 0.6, delay: isOpen ? 0.06 : 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="h-24 w-32 rounded-t-lg border border-white/80 bg-gradient-to-b from-[#ECEEEF] via-[#D8DCE0] to-[#BFC5CA] p-2 shadow-[0_10px_24px_rgba(41,36,33,0.22)] sm:h-28 sm:w-40"
          >
            <div className="mx-auto mt-1 h-1.5 w-8 rounded-full bg-[#A5ACB3]/70" />
            <div className="mx-auto mt-6 h-3 w-3 rounded-full bg-[#A5ACB3]/50" />
          </motion.div>

          {/* Two leather/linen hardcover books beside the laptop */}
          <motion.div
            initial={false}
            animate={isOpen ? { y: 16, opacity: 1, rotate: 6 } : { y: 84, opacity: 0, rotate: 2 }}
            transition={{ duration: 0.6, delay: isOpen ? 0.14 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="-ml-10 flex items-end gap-1"
          >
            <div className="h-20 w-7 rounded-t-sm border-l-2 border-[#D8B467]/60 bg-gradient-to-b from-[#654536] to-[#4A3125] shadow-md sm:h-24 sm:w-8" />
            <div className="h-18 w-7 rounded-t-sm border-l-2 border-ivory-200/60 bg-gradient-to-b from-[#8F9E8B] to-[#6B7A67] shadow-md sm:h-22 sm:w-8" />
          </motion.div>
        </div>
      </div>
    );
  }

  // 3. HANDBAG: Leather pouch/diary & sunglasses sliding into top opening
  if (key === 'handbag' || categorySlug === 'leather-bags') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[8%] z-10 flex h-[40%] items-end justify-center overflow-hidden"
      >
        <div className="relative flex items-end justify-center gap-1.5">
          <motion.div
            initial={false}
            animate={isOpen ? { y: 10, opacity: 1, rotate: -6 } : { y: 72, opacity: 0, rotate: 0 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.08 : 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="h-20 w-24 rounded-t-md border border-[#E8D5C4] bg-gradient-to-b from-[#F5EBE3] to-[#DEC7B4] p-2 shadow-md sm:h-24 sm:w-28"
          >
            <div className="h-1 w-10 rounded-full bg-[#A8795C]/40" />
          </motion.div>
          <motion.div
            initial={false}
            animate={isOpen ? { y: 14, opacity: 1, rotate: 8 } : { y: 72, opacity: 0, rotate: 0 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.16 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="-ml-6 h-16 w-14 rounded-t-xl border border-[#D8B467]/60 bg-gradient-to-b from-[#463026] to-[#2B1C16] shadow-md sm:h-20 sm:w-16"
          />
        </div>
      </div>
    );
  }

  // 4. TRAVEL BAG: Folded linen shirt & passport folio sliding into duffel opening
  if (key === 'travel_bag' || categorySlug === 'travel-bags') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[8%] z-10 flex h-[38%] items-end justify-center overflow-hidden"
      >
        <div className="relative flex items-end justify-center">
          <motion.div
            initial={false}
            animate={isOpen ? { y: 12, opacity: 1, rotate: -4 } : { y: 70, opacity: 0, rotate: 0 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.08 : 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="h-16 w-28 rounded-t-xl border border-ivory-200 bg-gradient-to-b from-[#FAF7F2] via-[#EFE5D8] to-[#DFCEBC] shadow-md sm:h-20 sm:w-36"
          />
          <motion.div
            initial={false}
            animate={isOpen ? { y: 14, opacity: 1, rotate: 8 } : { y: 70, opacity: 0, rotate: 2 }}
            transition={{ duration: 0.55, delay: isOpen ? 0.16 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="-ml-6 h-18 w-14 rounded-t-md border border-[#D8B467]/60 bg-gradient-to-b from-[#5A3B2E] to-[#3B251C] shadow-md sm:h-20 sm:w-16"
          />
        </div>
      </div>
    );
  }

  return null;
}
