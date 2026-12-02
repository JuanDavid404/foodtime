import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { MenuItem } from '../types/foodtime';
import { DishVisual } from './DishVisual';

interface DishCardProps {
  item: MenuItem;
  index: number;
  onSelect: (item: MenuItem) => void;
  onAdd: (item: MenuItem, quantity: number) => void;
}

export function DishCard({ item, index, onSelect, onAdd }: DishCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd() {
    onAdd(item, quantity);
    setJustAdded(true);
    setQuantity(1);
    setTimeout(() => setJustAdded(false), 1100);
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24), ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-900/5"
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100 text-left focus-visible:outline-2 focus-visible:outline-orange-500"
      >
        <DishVisual
          image={item.image}
          artworkKey={item.artworkKey}
          name={item.name}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        <span className="pointer-events-none absolute right-3 bottom-3 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-900 opacity-0 shadow-sm backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100">
          Ver detalle
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500">
          <div className="flex items-center gap-2 truncate">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{item.prepMinutes} min aprox.</span>
          </div>
          {item.popular && (
            <span className="font-semibold text-orange-600 whitespace-nowrap shrink-0">
              Favorito
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(item)}
          className="mt-1.5 text-left focus-visible:outline-2 focus-visible:outline-orange-500"
        >
          <h3 className="font-display text-lg font-bold tracking-tight text-zinc-900 transition-colors group-hover:text-orange-600">
            {item.name}
          </h3>
        </button>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-600">
          {item.shortDescription}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4">
          <span className="font-mono text-lg font-bold text-zinc-900 tabular-nums whitespace-nowrap">
            S/ {item.price.toFixed(2)}
          </span>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-zinc-200 bg-zinc-50">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={`Disminuir cantidad de ${item.name}`}
                className="flex h-9 w-8 items-center justify-center rounded-l-xl text-zinc-600 transition hover:bg-zinc-200/70 active:scale-95"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label={`Aumentar cantidad de ${item.name}`}
                className="flex h-9 w-8 items-center justify-center rounded-r-xl text-zinc-600 transition hover:bg-zinc-200/70 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleAdd}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-orange-500 text-white hover:bg-orange-600'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Agregado</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Agregar</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
