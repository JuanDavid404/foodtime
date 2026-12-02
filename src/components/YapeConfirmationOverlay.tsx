import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Bike, Clock, Store } from 'lucide-react';
import type { Order } from '../types/foodtime';

interface YapeConfirmationOverlayProps {
  order: Order | null;
  onProceedToTracking: (order: Order) => void;
}

export function YapeConfirmationOverlay({
  order,
  onProceedToTracking,
}: YapeConfirmationOverlayProps) {
  useEffect(() => {
    if (!order) return;
    const timer = setTimeout(() => {
      onProceedToTracking(order);
    }, 3800);
    return () => clearTimeout(timer);
  }, [order, onProceedToTracking]);

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const distance = 68 + (i % 3) * 18;
        return {
          id: i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          size: i % 2 === 0 ? 8 : 6,
          color:
            i % 3 === 0 ? '#FF5A1F' : i % 3 === 1 ? '#10B981' : '#F59E0B',
          delay: 0.35 + (i % 4) * 0.04,
        };
      }),
    []
  );

  return (
    <AnimatePresence>
      {order && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-orange-500 via-orange-600 to-zinc-950 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmación de pedido"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-7 text-center shadow-2xl"
          >
            <img
              src="/assets/aistudio/image_f53474c3.png"
              alt="FOODTIME"
              className="mx-auto mb-2 h-14 w-auto object-contain"
            />

            {/* Animated Check Circle + Bursting Particles */}
            <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [0.5, 1.25, 1], opacity: [0, 0.35, 0] }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="absolute h-28 w-28 rounded-full bg-emerald-400"
              />

              {particles.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    scale: [0, 1.2, 0.2],
                    opacity: [0, 1, 0],
                  }}
                  transition={{
                    duration: 0.85,
                    delay: p.delay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                  }}
                  className="absolute rounded-full"
                />
              ))}

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.06 }}
                className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/30"
              >
                <svg
                  viewBox="0 0 48 48"
                  className="h-12 w-12 text-white"
                  fill="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M12 25L20.5 33.5L36.5 16"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.42, duration: 0.32 }}
            >
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-zinc-900">
                ¡Tu pedido fue confirmado!
              </h2>
              <p className="mt-1.5 text-sm text-zinc-500">
                Ya lo enviamos a cocina. Puedes seguir cada avance en vivo.
              </p>

              <div className="mt-5 rounded-2xl border border-zinc-100 bg-zinc-50 p-4 text-left">
                <div className="flex items-center justify-between border-b border-zinc-200/70 pb-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Código de pedido
                    </span>
                    <p className="font-mono text-xl font-bold text-orange-600 tabular-nums">
                      {order.code}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Total
                    </span>
                    <p className="font-mono text-lg font-bold text-zinc-900 tabular-nums">
                      S/ {order.total.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2 text-xs text-zinc-600">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                      {order.deliveryMethod === 'delivery' ? (
                        <Bike className="h-3.5 w-3.5 text-orange-500" />
                      ) : (
                        <Store className="h-3.5 w-3.5 text-orange-500" />
                      )}
                      {order.deliveryMethod === 'delivery'
                        ? 'Delivery a domicilio'
                        : 'Recojo en restaurante'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-zinc-900 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-orange-500" />
                      ~{order.estimatedMinutes} min
                    </span>
                  </div>

                  <p className="line-clamp-2 text-zinc-500">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(' · ')}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => onProceedToTracking(order)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800"
                >
                  <span>Ver seguimiento en vivo</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>

                {/* Auto-advance visual timer bar */}
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-zinc-100">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 3.7, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full bg-orange-500"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-400">
                  Cambiando automáticamente a tu seguimiento...
                </p>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
