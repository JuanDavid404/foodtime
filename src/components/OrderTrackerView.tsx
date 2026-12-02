import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bike,
  Check,
  ChefHat,
  Clock,
  Flame,
  PackageCheck,
  Receipt,
  Search,
  Sparkles,
  Store,
  XCircle,
} from 'lucide-react';
import type { Order, OrderStatus } from '../types/foodtime';
import { lookupOrderByCode } from '../services/orderService';

interface OrderTrackerViewProps {
  orders: Order[];
  selectedOrderCode: string | null;
  onSelectOrderCode: (code: string) => void;
  onBackToMenu: () => void;
}

const TRACKING_STEPS: {
  status: OrderStatus;
  label: string;
  description: string;
}[] = [
  {
    status: 'received',
    label: 'Pedido recibido',
    description: 'Tu orden ingresó al sistema y espera confirmación de cocina.',
  },
  {
    status: 'accepted',
    label: 'Pedido aceptado',
    description: 'El restaurante confirmó tu pedido y asignó tiempo estimado.',
  },
  {
    status: 'preparing',
    label: 'Preparando tu comida',
    description: 'Nuestros cocineros están preparando tus platos al momento.',
  },
  {
    status: 'ready',
    label: 'Pedido listo',
    description: 'Tu comida está lista y empacada para entrega.',
  },
  {
    status: 'delivered',
    label: 'Pedido entregado',
    description: '¡Buen provecho! Gracias por pedir en FOODTIME.',
  },
];

function getStepIndex(status: OrderStatus): number {
  const idx = TRACKING_STEPS.findIndex((s) => s.status === status);
  return idx === -1 ? 0 : idx;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OrderTrackerView({
  orders,
  selectedOrderCode,
  onSelectOrderCode,
  onBackToMenu,
}: OrderTrackerViewProps) {
  const [searchCode, setSearchCode] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const activeOrder =
    orders.find((o) => o.code === selectedOrderCode) || orders[0] || null;

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setSearchError(null);
    const cleaned = searchCode.trim().toUpperCase();
    if (!cleaned) return;

    const localMatch = orders.find((o) => o.code.toUpperCase() === cleaned);
    if (localMatch) {
      onSelectOrderCode(localMatch.code);
      setSearchCode('');
      return;
    }

    try {
      const found = await lookupOrderByCode(cleaned);
      if (!found) {
        setSearchError(`No encontramos ningún pedido con el código "${cleaned}".`);
        return;
      }
      onSelectOrderCode(found.code);
      setSearchCode('');
    } catch {
      setSearchError('No se pudo consultar el pedido en este momento.');
    }
  }

  // Compute remaining time strictly from admin-controlled server timestamps
  let remainingSeconds = 0;
  let progressRatio = 0;

  if (activeOrder) {
    const stepIdx = getStepIndex(activeOrder.status);
    if (activeOrder.status === 'received') {
      remainingSeconds = activeOrder.estimatedMinutes * 60;
      progressRatio = 0.14;
    } else if (
      (activeOrder.status === 'accepted' || activeOrder.status === 'preparing') &&
      activeOrder.prepTargetAt &&
      activeOrder.prepStartedAt
    ) {
      remainingSeconds = Math.max(0, Math.round((activeOrder.prepTargetAt - now) / 1000));
      const totalSpan = Math.max(1, activeOrder.prepTargetAt - activeOrder.prepStartedAt);
      const elapsed = Math.max(0, now - activeOrder.prepStartedAt);
      const timeFraction = Math.min(1, elapsed / totalSpan);
      const baseStage = activeOrder.status === 'accepted' ? 0.35 : 0.55;
      progressRatio = Math.min(0.88, baseStage + timeFraction * 0.3);
    } else if (activeOrder.status === 'ready') {
      remainingSeconds = 0;
      progressRatio = 0.92;
    } else if (activeOrder.status === 'delivered') {
      remainingSeconds = 0;
      progressRatio = 1;
    } else if (activeOrder.status === 'rejected') {
      remainingSeconds = 0;
      progressRatio = 0;
    } else {
      progressRatio = (stepIdx + 1) / TRACKING_STEPS.length;
    }
  }

  const circleRadius = 58;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference * (1 - progressRatio);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Toolbar: Back + Order Code Lookup */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition hover:text-orange-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al menú</span>
          </button>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Seguimiento inteligente en vivo
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Los tiempos y estados se actualizan automáticamente solo cuando cocina confirma un cambio.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex w-full max-w-xs items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Buscar código (FT-...)"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-3 pl-9 font-mono text-xs uppercase text-zinc-900 placeholder:normal-case placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            Buscar
          </button>
        </form>
      </div>

      {searchError && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {searchError}
        </div>
      )}

      {/* Recent orders switcher if user has multiple */}
      {orders.length > 1 && (
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-medium text-zinc-500 whitespace-nowrap">
            Pedidos activos y recientes:
          </span>
          {orders.slice(0, 6).map((ord) => (
            <button
              key={ord.id}
              type="button"
              onClick={() => onSelectOrderCode(ord.code)}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                activeOrder?.code === ord.code
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {ord.code}
            </button>
          ))}
        </div>
      )}

      {!activeOrder ? (
        <div className="mt-10 rounded-3xl border border-zinc-200 bg-zinc-50/70 px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Receipt className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-zinc-900">
            Aún no tienes un pedido en curso
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500">
            Realiza un pedido desde nuestra carta o ingresa un código existente (ej. FT-1234) para consultar su estado en tiempo real.
          </p>
          <button
            type="button"
            onClick={onBackToMenu}
            className="mt-6 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700"
          >
            Explorar el menú
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Visual Circular Timer + 5-Stage Progress */}
          <div className="space-y-6 lg:col-span-7">
            <motion.div
              key={activeOrder.code}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-6">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>Código</span>
                    <span aria-hidden="true">·</span>
                    <span>Hora del pedido: {formatTime(activeOrder.createdAt)}</span>
                  </div>
                  <h2 className="mt-1 font-mono text-3xl font-bold tracking-tight text-zinc-900 tabular-nums">
                    {activeOrder.code}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-zinc-700">
                    Cliente: {activeOrder.customerName}
                  </p>
                </div>

                {/* Circular Progress & Timer */}
                <div className="flex items-center gap-4">
                  <div className="relative flex h-36 w-36 items-center justify-center">
                    <svg className="h-36 w-36 -rotate-90" viewBox="0 0 136 136">
                      <circle
                        cx="68"
                        cy="68"
                        r={circleRadius}
                        stroke="#f4f4f5"
                        strokeWidth="10"
                        fill="none"
                      />
                      <motion.circle
                        cx="68"
                        cy="68"
                        r={circleRadius}
                        stroke={
                          activeOrder.status === 'rejected'
                            ? '#e11d48'
                            : activeOrder.status === 'ready' || activeOrder.status === 'delivered'
                            ? '#10b981'
                            : '#ff5a1f'
                        }
                        strokeWidth="10"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={circleCircumference}
                        initial={{ strokeDashoffset: circleCircumference }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      {activeOrder.status === 'rejected' ? (
                        <>
                          <XCircle className="h-6 w-6 text-rose-600" />
                          <span className="mt-1 text-xs font-bold text-rose-700">Rechazado</span>
                        </>
                      ) : activeOrder.status === 'ready' ? (
                        <>
                          <Sparkles className="h-6 w-6 text-emerald-600" />
                          <span className="mt-1 text-sm font-bold text-emerald-700">¡Listo!</span>
                        </>
                      ) : activeOrder.status === 'delivered' ? (
                        <>
                          <PackageCheck className="h-6 w-6 text-emerald-600" />
                          <span className="mt-1 text-xs font-bold text-emerald-700">Entregado</span>
                        </>
                      ) : activeOrder.status === 'received' ? (
                        <>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            Estimado
                          </span>
                          <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                            {activeOrder.estimatedMinutes}m
                          </span>
                          <span className="text-[10px] text-zinc-500">Por confirmar</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                            Restante
                          </span>
                          <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                            {formatCountdown(remainingSeconds)}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            Meta {activeOrder.estimatedMinutes}m
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Horizontal Linear Progress Bar */}
              {activeOrder.status !== 'rejected' ? (
                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                    <span>Progreso del pedido</span>
                    <span className="font-mono font-semibold text-orange-600 tabular-nums">
                      {Math.round(progressRatio * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.round(progressRatio * 100)}%` }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full ${
                        activeOrder.status === 'ready' || activeOrder.status === 'delivered'
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-orange-500 to-amber-500'
                      }`}
                    />
                  </div>

                  {/* 5-Stage Timeline */}
                  <div className="mt-8 space-y-5">
                    {TRACKING_STEPS.map((step, index) => {
                      const currentStepIndex = getStepIndex(activeOrder.status);
                      const isCompleted = index < currentStepIndex || activeOrder.status === 'delivered';
                      const isCurrent = index === currentStepIndex && activeOrder.status !== 'delivered';
                      const historyMatch = [...activeOrder.history]
                        .reverse()
                        .find((h) => h.status === step.status);

                      return (
                        <motion.div
                          key={step.status}
                          layout
                          className="relative flex items-start gap-4"
                        >
                          {index < TRACKING_STEPS.length - 1 && (
                            <span
                              aria-hidden="true"
                              className={`absolute top-9 left-4.5 h-8 w-0.5 ${
                                isCompleted ? 'bg-orange-500' : 'bg-zinc-200'
                              }`}
                            />
                          )}

                          <div
                            className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isCompleted
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : isCurrent
                                ? 'border-orange-500 bg-orange-50 text-orange-600 ring-4 ring-orange-500/15'
                                : 'border-zinc-200 bg-white text-zinc-400'
                            }`}
                          >
                            {isCompleted ? (
                              <Check className="h-4 w-4" />
                            ) : step.status === 'preparing' ? (
                              <Flame className="h-4 w-4" />
                            ) : step.status === 'accepted' ? (
                              <ChefHat className="h-4 w-4" />
                            ) : (
                              <Clock className="h-4 w-4" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-sm font-semibold ${
                                  isCurrent
                                    ? 'text-orange-600'
                                    : isCompleted
                                    ? 'text-zinc-900'
                                    : 'text-zinc-400'
                                }`}
                              >
                                {step.label}
                              </p>
                              {historyMatch && (
                                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                                  {formatTime(historyMatch.timestamp)}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-zinc-500">
                              {historyMatch?.note || step.description}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5">
                  <h3 className="font-display text-base font-bold text-rose-900">
                    Pedido cancelado por el restaurante
                  </h3>
                  <p className="mt-1 text-sm text-rose-700">
                    Motivo: {activeOrder.rejectionReason || 'No disponible en este momento.'}
                  </p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Right: Order Details, Delivery Info & Admin Time Update Log */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl border border-zinc-200 bg-white p-6">
              <h3 className="font-display text-lg font-bold text-zinc-900">
                Detalle del pedido
              </h3>

              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-zinc-50 p-3.5 text-xs text-zinc-700">
                {activeOrder.deliveryMethod === 'delivery' ? (
                  <Bike className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                ) : (
                  <Store className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                )}
                <div>
                  <p className="font-semibold text-zinc-900">
                    {activeOrder.deliveryMethod === 'delivery'
                      ? 'Delivery a domicilio'
                      : 'Recojo en restaurante'}
                  </p>
                  {activeOrder.deliveryMethod === 'delivery' ? (
                    <p className="mt-0.5 text-zinc-600">
                      {activeOrder.deliveryAddress}
                      {activeOrder.deliveryReference ? ` (${activeOrder.deliveryReference})` : ''}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-zinc-600">
                      Presenta el código {activeOrder.code} en barra cuando figure como listo.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 divide-y divide-zinc-100">
                {activeOrder.items.map((item, idx) => (
                  <div
                    key={`${item.itemId}-${idx}`}
                    className="flex items-start justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">
                        <span className="font-mono font-semibold text-orange-600 tabular-nums">
                          {item.quantity}x
                        </span>{' '}
                        {item.name}
                      </p>
                      {item.notes && (
                        <p className="mt-0.5 text-xs text-zinc-500">Nota: {item.notes}</p>
                      )}
                    </div>
                    <span className="font-mono text-sm font-medium text-zinc-700 tabular-nums whitespace-nowrap">
                      S/ {(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-1.5 border-t border-zinc-200 pt-4 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    S/ {activeOrder.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Entrega</span>
                  <span className="font-mono tabular-nums">
                    {activeOrder.deliveryFee === 0
                      ? 'Gratis'
                      : `S/ ${activeOrder.deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 text-base font-bold text-zinc-900">
                  <span>Total</span>
                  <span className="font-mono text-orange-600 tabular-nums">
                    S/ {activeOrder.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Real-time Admin Log */}
            <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Bitácora en tiempo real
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {[...activeOrder.history].reverse().map((event, idx) => (
                  <li key={`${event.timestamp}-${idx}`} className="flex items-start gap-2.5">
                    <span className="font-mono text-[11px] font-semibold text-zinc-400 tabular-nums">
                      {formatTime(event.timestamp)}
                    </span>
                    <span className="text-zinc-700">{event.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
