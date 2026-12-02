import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Clock, Heart, Minus, Plus, ShoppingBag, Utensils } from 'lucide-react';
import type { MenuItem } from '../types/foodtime';
import { DishVisual } from './DishVisual';

interface ProductDetailViewProps {
  item: MenuItem;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  onAddToCart: (item: MenuItem, quantity: number, notes: string) => void;
}

export function ProductDetailView({
  item,
  isFavorite,
  onToggleFavorite,
  onBack,
  onAddToCart,
}: ProductDetailViewProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-6xl px-0 pb-24 sm:px-6 sm:py-8 lg:px-8"
    >
      <div className="overflow-hidden bg-white sm:rounded-3xl sm:border sm:border-zinc-200/80 sm:shadow-sm lg:grid lg:grid-cols-12">
        {/* Protagonist Large Dish Photograph */}
        <div className="relative h-80 w-full bg-zinc-100 sm:h-96 lg:col-span-6 lg:h-full lg:min-h-[520px]">
          <DishVisual
            image={item.image}
            artworkKey={item.artworkKey}
            name={item.name}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/25" />

          {/* Floating Back & Favorite Buttons */}
          <div className="absolute top-4 right-4 left-4 flex items-center justify-between">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onBack}
              aria-label="Regresar al menú"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white/95 px-4 text-xs font-bold text-zinc-900 shadow-lg backdrop-blur-sm transition hover:bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Regresar</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.88 }}
              type="button"
              onClick={() => onToggleFavorite(item.id)}
              aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 shadow-lg backdrop-blur-sm transition hover:bg-white"
            >
              <Heart
                className={`h-5 w-5 transition-colors ${
                  isFavorite ? 'fill-rose-500 text-rose-500' : 'text-zinc-700'
                }`}
              />
            </motion.button>
          </div>

          <div className="absolute bottom-5 left-5 flex items-center gap-2 text-xs font-semibold text-white">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-orange-300" />
              Preparación: {item.prepMinutes} min
            </span>
          </div>
        </div>

        {/* Details & Contiguous Purchase Module */}
        <div className="relative -mt-6 flex flex-col justify-between rounded-t-3xl bg-white p-6 sm:mt-0 sm:p-8 lg:col-span-6 lg:p-10">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-orange-600">{item.category}</p>
                <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
                  {item.name}
                </h1>
              </div>

              <div className="text-right">
                <p className="text-[11px] font-medium text-zinc-400">Precio</p>
                <p className="font-mono text-2xl font-extrabold text-orange-600 tabular-nums sm:text-3xl">
                  S/ {item.price.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-zinc-100 py-3 text-xs font-medium text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-orange-500" />
                Tiempo estimado: {item.prepMinutes} min
              </span>
              {item.spicyLevel && (
                <>
                  <span aria-hidden="true" className="text-zinc-300">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Utensils className="h-4 w-4 text-orange-500" />
                    Picante: {item.spicyLevel}
                  </span>
                </>
              )}
            </div>

            <div className="mt-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Descripción gastronómica
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-700 sm:text-base">
                {item.fullDescription}
              </p>
            </div>

            <div className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Ingredientes principales
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {item.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-zinc-700"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <label
                htmlFor="detail-kitchen-notes"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-400"
              >
                Indicaciones para cocina (opcional)
              </label>
              <textarea
                id="detail-kitchen-notes"
                rows={2}
                maxLength={180}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Sin cebolla china, ají aparte, bien dorado..."
                className="mt-2 w-full rounded-2xl border border-zinc-200 bg-[#FAF8F5] px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4 border-t border-zinc-100 pt-6">
            <div className="flex items-center rounded-2xl border border-zinc-200 bg-[#FAF8F5] p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Disminuir cantidad"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 transition hover:bg-white active:scale-95"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-mono text-base font-bold text-zinc-900 tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Aumentar cantidad"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 transition hover:bg-white active:scale-95"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                onAddToCart(item, quantity, notes.trim());
                onBack();
              }}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF5A1F] to-[#EA480F] px-6 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-700"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="whitespace-nowrap">
                Agregar al carrito · S/ {(item.price * quantity).toFixed(2)}
              </span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
