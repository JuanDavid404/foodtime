import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { MenuItem } from '../types/foodtime';
import { DishVisual } from './DishVisual';

interface DishDetailModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (item: MenuItem, quantity: number, notes: string) => void;
}

export function DishDetailModal({ item, onClose, onAdd }: DishDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (item) {
      setQuantity(1);
      setNotes('');
    }
  }, [item]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (item) {
      window.addEventListener('keydown', handleKey);
    }
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dish-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="relative h-60 w-full shrink-0 overflow-hidden bg-zinc-100 sm:h-68">
              <DishVisual
                image={item.image}
                artworkKey={item.artworkKey}
                name={item.name}
                className="transition-transform duration-500"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar detalles del plato"
                className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="absolute bottom-4 left-5 flex items-center gap-2 text-xs font-medium text-white/95">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Preparación base: {item.prepMinutes} min
                </span>
              </div>
            </div>

            <div className="custom-scrollbar flex-1 overflow-y-auto p-6">
              <div className="flex items-start justify-between gap-4">
                <h2
                  id="dish-modal-title"
                  className="font-display text-2xl font-bold tracking-tight text-zinc-900"
                >
                  {item.name}
                </h2>
                <span className="font-mono text-xl font-bold text-orange-600 tabular-nums whitespace-nowrap">
                  S/ {item.price.toFixed(2)}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-zinc-600">{item.fullDescription}</p>

              <div className="mt-5 border-t border-zinc-100 pt-4">
                <p className="text-xs font-semibold tracking-wide text-zinc-500">
                  Ingredientes principales
                </p>
                <p className="mt-1.5 text-sm text-zinc-700">
                  {item.ingredients.join(' · ')}
                </p>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="dish-notes"
                  className="block text-xs font-semibold tracking-wide text-zinc-700"
                >
                  Indicaciones para cocina (opcional)
                </label>
                <textarea
                  id="dish-notes"
                  rows={2}
                  maxLength={180}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Sin cebolla china, ají aparte, término medio..."
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-zinc-100 bg-zinc-50/70 px-6 py-4">
              <div className="flex items-center rounded-xl border border-zinc-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Disminuir cantidad"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-700 transition hover:bg-zinc-100 active:scale-95"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Aumentar cantidad"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-700 transition hover:bg-zinc-100 active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => {
                  onAdd(item, quantity, notes.trim());
                  onClose();
                }}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="whitespace-nowrap">
                  Agregar · S/ {(item.price * quantity).toFixed(2)}
                </span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
