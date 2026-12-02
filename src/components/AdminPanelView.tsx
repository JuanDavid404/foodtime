import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bike,
  Check,
  ChefHat,
  Clock,
  Flame,
  Info,
  Minus,
  PackageCheck,
  Plus,
  Search,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import type { Order, OrderStatus } from '../types/foodtime';
import { MENU_ITEMS } from '../data/menuData';

interface AdminPanelViewProps {
  orders: Order[];
  sseConnected: boolean;
  onUpdateOrder: (
    orderId: string,
    payload: {
      status?: OrderStatus;
      estimatedMinutes?: number;
      rejectionReason?: string;
    }
  ) => Promise<void>;
  onCreateDemoOrder: () => Promise<void>;
  onOpenTracking: (code: string) => void;
}

const STATUS_LABEL: Record<OrderStatus, { text: string; tone: string }> = {
  received: { text: 'Recibido', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  accepted: { text: 'Aceptado', tone: 'bg-sky-50 text-sky-800 border-sky-200' },
  preparing: { text: 'Preparando', tone: 'bg-orange-50 text-orange-800 border-orange-200' },
  ready: { text: 'Listo', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  delivered: { text: 'Entregado', tone: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
  rejected: { text: 'Rechazado', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function AdminPanelView({
  orders,
  sseConnected,
  onUpdateOrder,
  onCreateDemoOrder,
  onOpenTracking,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customMinutes, setCustomMinutes] = useState<Record<string, number>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showArchInfo, setShowArchInfo] = useState(false);

  const totalCount = orders.length;
  const pendingCount = orders.filter((o) => o.status === 'received').length;
  const preparingCount = orders.filter(
    (o) => o.status === 'accepted' || o.status === 'preparing'
  ).length;
  const completedCount = orders.filter((o) => o.status === 'delivered').length;

  const filteredOrders = orders.filter((o) => {
    const isHistory = o.status === 'delivered' || o.status === 'rejected';
    if (tab === 'active' && isHistory) return false;
    if (tab === 'history' && !isHistory) return false;

    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      o.code.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q)
    );
  });

  const selectedOrder =
    filteredOrders.find((o) => o.id === selectedId) || filteredOrders[0] || null;

  async function runAction(
    orderId: string,
    payload: { status?: OrderStatus; estimatedMinutes?: number; rejectionReason?: string }
  ) {
    setBusyId(orderId);
    try {
      await onUpdateOrder(orderId, payload);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-xs text-zinc-500">
            <span className="font-semibold text-orange-600">Panel Administrativo</span>
            <span aria-hidden="true">·</span>
            <span>
              Sincronización SSE: {sseConnected ? 'Conectada en vivo' : 'Reconectando'}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Gestión de Cocina y Pedidos
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowArchInfo((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 whitespace-nowrap"
          >
            <Info className="h-4 w-4 text-orange-600" />
            <span>Modo Demo vs Producción</span>
          </button>

          <button
            type="button"
            onClick={onCreateDemoOrder}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-98 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Simular pedido entrante</span>
          </button>
        </div>
      </div>

      {/* Explicit Real vs Simulated Distinction Banner */}
      {showArchInfo && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 md:grid-cols-2"
        >
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Funciones reales en ejecución (Servidor local)
            </h2>
            <ul className="mt-2 space-y-1 text-xs text-zinc-600">
              <li>• Sincronización en tiempo real mediante Server-Sent Events (SSE) y BroadcastChannel entre vistas y pestañas.</li>
              <li>• Persistencia local de pedidos en servidor Express (.data/orders.json) y cálculo real de subtotales y delivery.</li>
              <li>• Temporizador determinista y cambios de estado exclusivamente bajo control manual del administrador.</li>
            </ul>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Funciones simuladas / Pendientes de nube
            </h2>
            <ul className="mt-2 space-y-1 text-xs text-zinc-600">
              <li>• Base de datos en la nube (Firebase Firestore / Supabase no configurado en esta sesión).</li>
              <li>• Autenticación OAuth real (reemplazada por acceso local con PIN demo 2026).</li>
              <li>• Pasarela de pago Yape/Plin y notificaciones push móviles (FCM).</li>
            </ul>
          </div>
        </motion.div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Total de pedidos</p>
          <p className="mt-2 font-mono text-3xl font-bold text-zinc-900 tabular-nums">
            {totalCount}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Pedidos pendientes</p>
          <p className="mt-2 font-mono text-3xl font-bold text-amber-600 tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">En preparación</p>
          <p className="mt-2 font-mono text-3xl font-bold text-orange-600 tabular-nums">
            {preparingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Completados</p>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-600 tabular-nums">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'active'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Pedidos activos ({orders.filter((o) => o.status !== 'delivered' && o.status !== 'rejected').length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'history'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Historial ({orders.filter((o) => o.status === 'delivered' || o.status === 'rejected').length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por código, cliente o celular"
            className="h-10 w-full rounded-xl border border-zinc-200 bg-white pr-3 pl-9 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Orders Workspace */}
      {filteredOrders.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-zinc-200 bg-zinc-50/60 px-6 py-16 text-center">
          <ChefHat className="mx-auto h-10 w-10 text-zinc-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-zinc-900">
            {tab === 'active' ? 'No hay pedidos activos en este momento' : 'El historial está vacío'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500">
            Cuando un cliente realice un pedido en la tienda, aparecerá aquí instantáneamente. También puedes usar el botón superior para generar un pedido de prueba.
          </p>
          {tab === 'active' && (
            <button
              type="button"
              onClick={onCreateDemoOrder}
              className="mt-5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-600"
            >
              Simular pedido entrante ({MENU_ITEMS[0].name})
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Orders Queue */}
          <div className="space-y-3 lg:col-span-7">
            {filteredOrders.map((order) => {
              const statusMeta = STATUS_LABEL[order.status];
              const isSelected = selectedOrder?.id === order.id;
              const draftMinutes = customMinutes[order.id] ?? order.estimatedMinutes;
              const isBusy = busyId === order.id;

              return (
                <motion.div
                  key={order.id}
                  layout
                  onClick={() => setSelectedId(order.id)}
                  className={`cursor-pointer rounded-2xl border p-5 transition ${
                    isSelected
                      ? 'border-orange-500 bg-white shadow-md shadow-orange-500/5'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                          {order.code}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.tone}`}
                        >
                          {statusMeta.text}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-zinc-800">
                        {order.customerName} ·{' '}
                        <span className="font-mono text-xs font-normal text-zinc-500">
                          {order.customerPhone}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                        S/ {order.total.toFixed(2)}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-zinc-500">
                        {order.deliveryMethod === 'delivery' ? (
                          <Bike className="h-3.5 w-3.5 text-orange-500" />
                        ) : (
                          <Store className="h-3.5 w-3.5 text-orange-500" />
                        )}
                        <span>
                          {order.deliveryMethod === 'delivery' ? 'Delivery' : 'Recojo'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Quick Admin Controls */}
                  {order.status !== 'delivered' && order.status !== 'rejected' && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5"
                    >
                      {/* Prep Time Editor */}
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="text-xs text-zinc-500">Tiempo:</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            const next = Math.max(5, draftMinutes - 5);
                            setCustomMinutes((m) => ({ ...m, [order.id]: next }));
                          }}
                          aria-label="Restar 5 minutos"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={180}
                          value={draftMinutes}
                          onChange={(e) =>
                            setCustomMinutes((m) => ({
                              ...m,
                              [order.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label="Minutos estimados"
                          className="h-7 w-13 rounded-lg border border-zinc-200 text-center font-mono text-xs font-semibold tabular-nums focus:border-orange-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            const next = Math.min(180, draftMinutes + 5);
                            setCustomMinutes((m) => ({ ...m, [order.id]: next }));
                          }}
                          aria-label="Sumar 5 minutos"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        {draftMinutes !== order.estimatedMinutes && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(order.id, { estimatedMinutes: draftMinutes })
                            }
                            className="ml-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-200"
                          >
                            Guardar tiempo
                          </button>
                        )}
                      </div>

                      {/* State Transition Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {order.status === 'received' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setRejectingId(rejectingId === order.id ? null : order.id)
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Rechazar</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runAction(order.id, {
                                  status: 'accepted',
                                  estimatedMinutes: draftMinutes,
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Aceptar</span>
                            </button>
                          </>
                        )}

                        {order.status === 'accepted' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(order.id, {
                                status: 'preparing',
                                estimatedMinutes: draftMinutes,
                              })
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 text-xs font-semibold text-white hover:bg-orange-600"
                          >
                            <Flame className="h-3.5 w-3.5" />
                            <span>Iniciar preparación</span>
                          </button>
                        )}

                        {order.status === 'preparing' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => runAction(order.id, { status: 'ready' })}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Marcar listo</span>
                          </button>
                        )}

                        {order.status === 'ready' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => runAction(order.id, { status: 'delivered' })}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
                          >
                            <PackageCheck className="h-3.5 w-3.5" />
                            <span>Confirmar entrega</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Inline rejection reason input */}
                  {rejectingId === order.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-2.5"
                    >
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Motivo de rechazo (ej. Sin stock de plato)"
                        className="h-8 flex-1 rounded-lg border border-rose-200 bg-white px-2.5 text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await runAction(order.id, {
                            status: 'rejected',
                            rejectionReason: rejectReason.trim() || 'Sin disponibilidad en cocina',
                          });
                          setRejectingId(null);
                          setRejectReason('');
                        }}
                        className="h-8 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Confirmar rechazo
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Right Column: Selected Order Inspector */}
          <div className="lg:col-span-5">
            {selectedOrder && (
              <div className="sticky top-24 rounded-3xl border border-zinc-200 bg-white p-6">
                <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Inspector de pedido
                    </span>
                    <h3 className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                      {selectedOrder.code}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTracking(selectedOrder.code)}
                    className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                  >
                    Ver vista cliente
                  </button>
                </div>

                <div className="mt-4 space-y-2 text-xs text-zinc-600">
                  <p>
                    <strong className="text-zinc-900">Cliente:</strong> {selectedOrder.customerName}
                  </p>
                  <p>
                    <strong className="text-zinc-900">Teléfono:</strong>{' '}
                    <span className="font-mono">{selectedOrder.customerPhone}</span>
                  </p>
                  <p>
                    <strong className="text-zinc-900">Entrega:</strong>{' '}
                    {selectedOrder.deliveryMethod === 'delivery'
                      ? `Delivery — ${selectedOrder.deliveryAddress}${
                          selectedOrder.deliveryReference
                            ? ` (${selectedOrder.deliveryReference})`
                            : ''
                        }`
                      : 'Recojo en restaurante'}
                  </p>
                  <p>
                    <strong className="text-zinc-900">Tiempo estimado actual:</strong>{' '}
                    <span className="font-mono font-semibold text-orange-600">
                      {selectedOrder.estimatedMinutes} min
                    </span>
                  </p>
                </div>

                <div className="mt-5 border-t border-zinc-100 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Comanda de cocina
                  </p>
                  <ul className="mt-2.5 divide-y divide-zinc-100 text-sm">
                    {selectedOrder.items.map((item, idx) => (
                      <li key={`${item.itemId}-${idx}`} className="py-2.5">
                        <div className="flex justify-between font-medium text-zinc-900">
                          <span>
                            <span className="font-mono font-bold text-orange-600">
                              {item.quantity}x
                            </span>{' '}
                            {item.name}
                          </span>
                          <span className="font-mono tabular-nums">
                            S/ {(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                        {item.notes && (
                          <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900">
                            Nota: {item.notes}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-zinc-100 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Cambiar estado manualmente
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    {(
                      ['accepted', 'preparing', 'ready', 'delivered'] as OrderStatus[]
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyId === selectedOrder.id || selectedOrder.status === st}
                        onClick={() => runAction(selectedOrder.id, { status: st })}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          selectedOrder.status === st
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-50'
                        }`}
                      >
                        {STATUS_LABEL[st].text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
