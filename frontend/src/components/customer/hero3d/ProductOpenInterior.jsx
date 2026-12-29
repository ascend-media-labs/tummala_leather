import { motion } from 'framer-motion';
import { Banknote, Briefcase, CreditCard, KeyRound, Laptop, Layers, ShieldCheck, Sparkles } from 'lucide-react';

/**
 * Renders a tactile, luxury interior view when a product opens at center stage.
 * Tailored per category (wallet with cards & cash, handbag suede pockets, etc.).
 */
export default function ProductOpenInterior({ categorySlug, shapePreset, reducedMotion }) {
  const key = shapePreset || categorySlug || 'handbag';

  // 1. WALLET: Opens to reveal stitched card slots with cards + tucked currency notes
  if (key === 'wallet' || categorySlug === 'wallets-cardholders') {
    return (
      <div className="relative flex w-full max-w-[360px] flex-col items-center justify-center rounded-2xl border border-leather-500/40 bg-gradient-to-br from-[#5A3B2E] via-[#4A3025] to-[#3B251C] p-4 text-ivory-50 shadow-[0_24px_48px_rgba(41,36,33,0.34)] sm:max-w-[420px] sm:p-5">
        {/* Saddle stitch inner border */}
        <div className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-ivory-200/30" />

        {/* Top Cash / Currency Compartment */}
        <div className="relative mb-3 w-full overflow-hidden rounded-xl border border-leather-400/30 bg-[#2E1C15]/80 px-3 py-2.5">
          <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-widest text-beige-200/80">
            <span className="inline-flex items-center gap-1">
              <Banknote className="h-3 w-3 text-[#D8B467]" />
              Cash Compartment
            </span>
            <span>Full-Length</span>
          </div>
          <div className="relative flex h-10 items-end gap-1.5">
            {[
              { bg: 'from-[#8BA888] to-[#6E8B6B]', label: '₹500', y: 2, rot: -2 },
              { bg: 'from-[#C89F7B] to-[#A67C58]', label: '₹200', y: 0, rot: 1 },
              { bg: 'from-[#B592B8] to-[#8F6D92]', label: '₹500', y: 3, rot: 3 },
            ].map((note, i) => (
              <motion.div
                key={i}
                initial={reducedMotion ? false : { y: 18, opacity: 0 }}
                animate={{ y: note.y, opacity: 1, rotate: note.rot }}
                transition={{ delay: 0.12 + i * 0.08, type: 'spring', stiffness: 180, damping: 16 }}
                className={`flex h-9 flex-1 items-center justify-between rounded-md border border-ivory-100/25 bg-gradient-to-r ${note.bg} px-2 text-[10px] font-semibold text-ivory-50 shadow-sm`}
              >
                <span>{note.label}</span>
                <span className="h-3 w-3 rounded-full border border-ivory-100/40" />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Bottom Bifold Card Slots */}
        <div className="grid w-full grid-cols-2 gap-3">
          {/* Left Wing: 3 Card Slots */}
          <div className="space-y-1.5 rounded-xl border border-leather-400/25 bg-[#462D23] p-2.5">
            <p className="text-[9px] uppercase tracking-wider text-beige-200/75">Card Slots</p>
            {[
              { color: 'from-[#2A2624] to-[#171413]', title: 'TUMMALA ELITE', num: '•••• 4821' },
              { color: 'from-[#D8B467] to-[#A8843B]', title: 'GOLD MEMBER', num: '•••• 9014' },
              { color: 'from-[#654536] to-[#4A3126]', title: 'ATELIER PASS', num: '•••• 1108' },
            ].map((card, i) => (
              <motion.div
                key={card.title}
                initial={reducedMotion ? false : { x: -16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.18 + i * 0.09, type: 'spring', stiffness: 190, damping: 17 }}
                className={`flex items-center justify-between rounded-md border border-ivory-100/20 bg-gradient-to-r ${card.color} px-2 py-1.5 text-[9px] shadow-sm`}
              >
                <span className="font-semibold tracking-wider text-ivory-50">{card.title}</span>
                <span className="font-mono text-ivory-100/80">{card.num}</span>
              </motion.div>
            ))}
          </div>

          {/* Right Wing: ID & Quick Access */}
          <div className="flex flex-col justify-between rounded-xl border border-leather-400/25 bg-[#462D23] p-2.5">
            <p className="text-[9px] uppercase tracking-wider text-beige-200/75">RFID Shielded</p>
            <motion.div
              initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.25, duration: 0.3 }}
              className="my-1.5 flex flex-1 flex-col items-center justify-center rounded-lg border border-ivory-200/20 bg-ivory-100/10 p-2 text-center"
            >
              <CreditCard className="h-5 w-5 text-[#D8B467]" />
              <span className="mt-1 text-[10px] font-medium text-ivory-100">6–8 Cards</span>
              <span className="text-[9px] text-beige-200/80">+ Hidden Slip</span>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // 2. HANDBAG: Unclasped suede interior with pockets & compartments
  if (key === 'handbag' || categorySlug === 'leather-bags') {
    return (
      <div className="relative flex w-full max-w-[360px] flex-col rounded-2xl border border-leather-500/40 bg-gradient-to-b from-[#EBDCCB] via-[#DFCBB4] to-[#C8A689] p-4 text-espresso-900 shadow-[0_24px_48px_rgba(41,36,33,0.28)] sm:max-w-[400px] sm:p-5">
        <div className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-leather-600/25" />
        <div className="mb-2.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-leather-700">
          <span>Suede-Lined Interior</span>
          <span className="rounded-full bg-leather-600 px-2 py-0.5 text-[9px] text-ivory-50">
            Brass Clasp Open
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { icon: Briefcase, title: 'Main Bay', desc: 'Tablet, Diary & Pouch' },
            { icon: ShieldCheck, title: 'Zipper Pocket', desc: 'Secured Valuables' },
            { icon: KeyRound, title: 'Brass Key Leash', desc: 'Quick-Clip Strap' },
            { icon: Sparkles, title: 'Phone & Card Slip', desc: 'Soft Micro-Suede' },
          ].map((slot, i) => (
            <motion.div
              key={slot.title}
              initial={reducedMotion ? false : { y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 + i * 0.07 }}
              className="rounded-xl border border-leather-500/20 bg-ivory-50/80 p-2.5 shadow-sm"
            >
              <slot.icon className="h-4 w-4 text-leather-600" />
              <p className="mt-1 text-xs font-semibold text-espresso-900">{slot.title}</p>
              <p className="text-[10px] text-espresso-700">{slot.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // 3. BACKPACK / LAPTOP BAG / TRAVEL BAG / BELT / FOOTWEAR / JACKET
  const presets = {
    backpack: {
      title: 'Rucksack Interior Open',
      badge: 'Full-Grain & Canvas',
      items: [
        { icon: Laptop, title: '16" Padded Sleeve', desc: 'Suspended shock guard' },
        { icon: Layers, title: 'Organizer Panel', desc: 'Cards, pens & cables' },
        { icon: ShieldCheck, title: 'Hidden Back Zip', desc: 'Passport & wallet safe' },
        { icon: Sparkles, title: '22L Main Cavity', desc: 'Everyday & studio gear' },
      ],
    },
    laptop_bag: {
      title: 'Workday Briefcase Open',
      badge: 'Executive Layout',
      items: [
        { icon: Laptop, title: 'Cushioned Tech Bay', desc: 'Fits up to 16" laptop' },
        { icon: CreditCard, title: 'Card & Pen Slots', desc: 'Leather-trimmed pockets' },
        { icon: Briefcase, title: 'Folio Divider', desc: 'A4 documents & charger' },
        { icon: ShieldCheck, title: 'Trolley Pass-Through', desc: 'Cabin travel ready' },
      ],
    },
    travel_bag: {
      title: 'Cabin Weekender Open',
      badge: '45L Spacious Hold',
      items: [
        { icon: Layers, title: 'Herringbone Lining', desc: '3–4 day wardrobe space' },
        { icon: ShieldCheck, title: 'Interior Zip Vault', desc: 'Watch, keys & passport' },
        { icon: Briefcase, title: 'Twin Slip Pockets', desc: 'Chargers & grooming kit' },
        { icon: Sparkles, title: 'Solid Brass Zip', desc: 'Wide-mouth easy pack' },
      ],
    },
    belt: {
      title: 'Unbuckled Craft Detail',
      badge: 'Single-Piece Hide',
      items: [
        { icon: ShieldCheck, title: 'Solid Brass Buckle', desc: 'Hand-cast antique finish' },
        { icon: Layers, title: '3.8mm Full-Grain', desc: 'Zero-split vegetable tan' },
        { icon: Sparkles, title: 'Burnished Edges', desc: 'Beeswax hand-sealed' },
        { icon: KeyRound, title: '5 Precision Holes', desc: 'Teardrop anti-stretch' },
      ],
    },
    footwear: {
      title: 'Hand-Lasted Construction',
      badge: 'Breathable Interior',
      items: [
        { icon: Layers, title: 'Calfskin Lining', desc: 'Moisture-wicking interior' },
        { icon: Sparkles, title: 'Cushioned Footbed', desc: 'Memory foam arch' },
        { icon: ShieldCheck, title: 'Stitched Welt', desc: 'Resoleable durability' },
        { icon: Briefcase, title: 'Stacked Heel', desc: 'Balanced all-day grip' },
      ],
    },
    jacket: {
      title: 'Unzipped Atelier Lining',
      badge: 'Supple Lambskin',
      items: [
        { icon: Layers, title: 'Quilted Satin Lining', desc: 'Breathable all-season drape' },
        { icon: ShieldCheck, title: 'Interior Welt Pocket', desc: 'Secure phone & wallet' },
        { icon: Sparkles, title: 'YKK Brass Zippers', desc: 'Heavy-gauge antique tone' },
        { icon: Briefcase, title: 'Tailored Cut', desc: 'Molds to your shoulders' },
      ],
    },
  };

  const config = presets[key] || presets.backpack;

  return (
    <div className="relative flex w-full max-w-[360px] flex-col rounded-2xl border border-leather-500/40 bg-gradient-to-b from-ivory-50 via-beige-100 to-beige-200/90 p-4 text-espresso-900 shadow-[0_24px_48px_rgba(41,36,33,0.28)] sm:max-w-[400px] sm:p-5">
      <div className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-leather-600/20" />
      <div className="mb-2.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-leather-700">
        <span>{config.title}</span>
        <span className="rounded-full bg-espresso-900 px-2 py-0.5 text-[9px] text-ivory-50">
          {config.badge}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {config.items.map((slot, i) => (
          <motion.div
            key={slot.title}
            initial={reducedMotion ? false : { y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 + i * 0.07 }}
            className="rounded-xl border border-beige-300/80 bg-ivory-50/90 p-2.5 shadow-sm"
          >
            <slot.icon className="h-4 w-4 text-leather-600" />
            <p className="mt-1 text-xs font-semibold text-espresso-900">{slot.title}</p>
            <p className="text-[10px] text-espresso-700">{slot.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
