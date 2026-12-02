import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Heart, Percent, Star, Users } from 'lucide-react';
import type { PromoOffer } from '../types/foodtime';

interface PromoCardProps {
  promo: PromoOffer;
  index: number;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOrderPromo: (promo: PromoOffer) => void;
}

export function PromoCard({
  promo,
  index,
  isFavorite,
  onToggleFavorite,
  onOrderPromo,
}: PromoCardProps) {
  const [justOrdered, setJustOrdered] = useState(false);

  function handleOrder() {
    onOrderPromo(promo);
    setJustOrdered(true);
    setTimeout(() => setJustOrdered(false), 1200);
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex min-h-[410px] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#FF5E24] via-[#F2470F] to-[#D43304] text-white shadow-xl shadow-orange-600/20 transition-transform duration-300 hover:-translate-y-1"
    >
      {/* Subtle ambient highlight for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-300/20 blur-3xl"
      />

      {/* Top Row: Cutout Discount Tag Left + Rating & Favorite Heart Right */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-br-3xl bg-white px-4 py-2.5 text-zinc-900 shadow-sm">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-white">
            <Percent className="h-3.5 w-3.5" />
          </span>
          <span className="font-mono text-sm font-extrabold tracking-tight tabular-nums">
            {promo.discountPercent}% OFF
          </span>
        </div>

        <div className="flex items-center gap-2.5 pt-3.5 pr-4">
          <div className="flex items-center gap-1 text-xs font-semibold text-white/95">
            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
            <span className="tabular-nums">{promo.rating}</span>
            <span className="text-white/75 font-normal">{promo.reviewsLabel}</span>
          </div>

          <motion.button
            whileTap={{ scale: 0.85 }}
            type="button"
            onClick={() => onToggleFavorite(promo.id)}
            aria-label={isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-105"
          >
            <Heart
              className={`h-4.5 w-4.5 transition-colors ${
                isFavorite ? 'fill-rose-500 text-rose-500' : 'text-orange-600'
              }`}
            />
          </motion.button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-1 flex-col justify-between px-6 pt-4 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-orange-100">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {promo.servings}
            </span>
            <span aria-hidden="true">·</span>
            <span>{promo.discountLabel}</span>
          </div>

          <h3 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-[26px]">
            {promo.title}
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-white/90 sm:text-sm">
            {promo.description}
          </p>

          {/* Included Peruvian/Chifa dishes chips */}
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {promo.includedItems.map((dish) => (
              <span
                key={dish}
                className="rounded-full border border-white/35 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs"
              >
                {dish}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Area: Left Pricing + CTA, Right Circular Dish Photo */}
        <div className="mt-6 flex items-end justify-between gap-2">
          <div className="relative z-20 flex flex-col items-start">
            <span className="font-mono text-xs font-medium text-white/75 line-through tabular-nums">
              Antes S/ {promo.originalPrice.toFixed(2)}
            </span>
            <span className="mt-0.5 font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
              S/ {promo.promoPrice.toFixed(2)}
            </span>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleOrder}
              className={`mt-4 inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-6 text-sm font-bold shadow-lg shadow-black/15 transition whitespace-nowrap ${
                justOrdered
                  ? 'bg-emerald-500 text-white'
                  : 'bg-white text-orange-600 hover:bg-orange-50'
              }`}
            >
              {justOrdered ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>¡Agregado!</span>
                </>
              ) : (
                <span>Pedir ahora</span>
              )}
            </motion.button>
          </div>

          {/* Bottom-Right Integrated Circular Culinary Photograph */}
          <div className="pointer-events-none relative -mr-10 -mb-10 h-38 w-38 shrink-0 sm:h-44 sm:w-44">
            <div className="h-full w-full overflow-hidden rounded-full border-4 border-white/25 bg-orange-950/20 shadow-2xl">
              <img
                src={promo.image}
                alt={promo.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
