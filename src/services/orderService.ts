import type { CartItem, DeliveryMethod, Order, OrderSSEPayload, OrderStatus } from '../types/foodtime';

const LOCAL_ORDERS_KEY = 'foodtime_local_orders_v1';
const CHANNEL_NAME = 'foodtime_orders';

function readLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: Order[]): void {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

function emitBroadcast(payload: OrderSSEPayload): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

function generateLocalCode(existing: Order[]): string {
  const used = new Set(existing.map((o) => o.code));
  for (let i = 0; i < 20; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `FT-${num}`;
    if (!used.has(code)) return code;
  }
  return `FT-${Date.now().toString().slice(-4)}`;
}

function computeEstimatedMinutes(items: CartItem[]): number {
  if (items.length === 0) return 15;
  const maxItemPrep = Math.max(...items.map((item) => Number(item.prepMinutes) || 15));
  const totalQty = items.reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0);
  const volumeBuffer = totalQty > 3 ? Math.min(12, (totalQty - 3) * 2) : 0;
  return Math.min(65, Math.max(10, maxItemPrep + volumeBuffer));
}

async function safeJson(res: Response): Promise<Record<string, unknown> | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  deliveryReference?: string;
  items: CartItem[];
}

export function getCachedLocalOrders(): Order[] {
  return readLocalOrders().sort((a, b) => b.createdAt - a.createdAt);
}

export function syncOrdersToLocalCache(orders: Order[]): void {
  writeLocalOrders(orders);
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  // Try Express backend first
  let validationError: string | null = null;
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    const data = await safeJson(res);
    if (res.ok && data?.order) {
      const serverOrder = data.order as Order;
      const current = readLocalOrders().filter((o) => o.id !== serverOrder.id);
      writeLocalOrders([serverOrder, ...current]);
      emitBroadcast({ type: 'order_created', order: serverOrder });
      return serverOrder;
    }

    // Real 400 validation error from our Express backend -> throw friendly message
    if (res.status === 400 && typeof data?.error === 'string') {
      validationError = data.error;
    }
    // Otherwise (404 static preview, 502, non-JSON) -> fall through to local fallback
  } catch {
    // Network / offline / static host error -> fall through to local fallback
  }

  if (validationError) {
    throw new Error(validationError);
  }

  // Fallback for static deployments / offline PWA mode
  const existing = readLocalOrders();
  const sanitizedItems: CartItem[] = input.items.map((item) => ({
    itemId: String(item.itemId || '').slice(0, 64),
    name: String(item.name || 'Plato').slice(0, 100),
    category: String(item.category || 'MENÚ').slice(0, 60),
    price: Math.max(0, Number(item.price) || 0),
    quantity: Math.max(1, Math.min(50, Math.round(Number(item.quantity) || 1))),
    prepMinutes: Math.max(5, Math.min(90, Math.round(Number(item.prepMinutes) || 15))),
    image: item.image,
    artworkKey: item.artworkKey,
    notes: item.notes,
    isPromo: Boolean(item.isPromo),
  }));

  const subtotal = Number(
    sanitizedItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
  );
  const deliveryFee = input.deliveryMethod === 'delivery' ? (subtotal >= 60 ? 0 : 5) : 0;
  const total = Number((subtotal + deliveryFee).toFixed(2));
  const estimatedMinutes = computeEstimatedMinutes(sanitizedItems);
  const now = Date.now();

  const localOrder: Order = {
    id: `ord_${now}_${Math.random().toString(36).slice(2, 7)}`,
    code: generateLocalCode(existing),
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.replace(/\s+/g, ''),
    customerEmail: input.customerEmail,
    deliveryMethod: input.deliveryMethod,
    deliveryAddress: input.deliveryMethod === 'delivery' ? input.deliveryAddress : undefined,
    deliveryReference: input.deliveryMethod === 'delivery' ? input.deliveryReference : undefined,
    items: sanitizedItems,
    subtotal,
    deliveryFee,
    total,
    status: 'received',
    estimatedMinutes,
    prepStartedAt: null,
    prepTargetAt: null,
    createdAt: now,
    updatedAt: now,
    lastTimeChangeByAdminAt: null,
    history: [
      {
        status: 'received',
        timestamp: now,
        note: 'Pedido recibido en sistema, esperando confirmación de cocina.',
      },
    ],
  };

  writeLocalOrders([localOrder, ...existing]);
  emitBroadcast({ type: 'order_created', order: localOrder });
  return localOrder;
}

export async function updateOrder(
  orderId: string,
  payload: {
    status?: OrderStatus;
    estimatedMinutes?: number;
    rejectionReason?: string;
  }
): Promise<Order | null> {
  // Try Express backend first
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await safeJson(res);
    if (res.ok && data?.order) {
      const updated = data.order as Order;
      const existing = readLocalOrders();
      const merged = existing.some((o) => o.id === updated.id)
        ? existing.map((o) => (o.id === updated.id ? updated : o))
        : [updated, ...existing];
      writeLocalOrders(merged);
      emitBroadcast({
        type: 'order_updated',
        order: updated,
        meta: {
          statusChanged: payload.status !== undefined,
          timeChanged: payload.estimatedMinutes !== undefined,
        },
      });
      return updated;
    }
  } catch {
    // Fall back to local state update
  }

  const existingList = readLocalOrders();
  const idx = existingList.findIndex((o) => o.id === orderId || o.code === orderId);
  if (idx === -1) return null;

  const existing = existingList[idx];
  const now = Date.now();
  const nextStatus: OrderStatus = payload.status ?? existing.status;
  const statusChanged = nextStatus !== existing.status;
  const hasMinutes =
    typeof payload.estimatedMinutes === 'number' && !Number.isNaN(payload.estimatedMinutes);
  const nextMinutes = hasMinutes
    ? Math.max(1, Math.min(180, Math.round(payload.estimatedMinutes!)))
    : existing.estimatedMinutes;
  const timeChanged = hasMinutes && nextMinutes !== existing.estimatedMinutes;

  let prepStartedAt = existing.prepStartedAt;
  let prepTargetAt = existing.prepTargetAt;
  let lastTimeChangeByAdminAt = existing.lastTimeChangeByAdminAt;

  if (nextStatus === 'accepted' || nextStatus === 'preparing') {
    if (!prepStartedAt || (statusChanged && existing.status === 'received')) {
      prepStartedAt = now;
      prepTargetAt = now + nextMinutes * 60_000;
    }
    if (timeChanged) {
      prepStartedAt = now;
      prepTargetAt = now + nextMinutes * 60_000;
      lastTimeChangeByAdminAt = now;
    }
  } else if (nextStatus === 'received') {
    if (timeChanged) lastTimeChangeByAdminAt = now;
  } else if (nextStatus === 'ready' || nextStatus === 'delivered' || nextStatus === 'rejected') {
    prepTargetAt = now;
  }

  const history = [...existing.history];
  if (statusChanged) {
    const noteMap: Record<OrderStatus, string> = {
      received: 'Pedido registrado.',
      accepted: `Pedido aceptado por cocina. Tiempo estimado: ${nextMinutes} min.`,
      preparing: `Cocina comenzó a preparar tu pedido (${nextMinutes} min).`,
      ready:
        existing.deliveryMethod === 'pickup'
          ? 'Tu pedido está listo para recoger en barra.'
          : 'Tu pedido está listo y saliendo con el repartidor.',
      delivered: 'Pedido entregado con éxito.',
      rejected: payload.rejectionReason
        ? `Pedido rechazado: ${payload.rejectionReason}`
        : 'Pedido rechazado por el restaurante.',
    };
    history.push({ status: nextStatus, timestamp: now, note: noteMap[nextStatus] });
  } else if (timeChanged) {
    history.push({
      status: nextStatus,
      timestamp: now,
      note: `Cocina actualizó el tiempo estimado a ${nextMinutes} minutos.`,
    });
  }

  const updated: Order = {
    ...existing,
    status: nextStatus,
    estimatedMinutes: nextMinutes,
    prepStartedAt,
    prepTargetAt,
    updatedAt: now,
    lastTimeChangeByAdminAt,
    rejectionReason:
      nextStatus === 'rejected'
        ? payload.rejectionReason || existing.rejectionReason || 'Sin disponibilidad en cocina'
        : existing.rejectionReason,
    history,
  };

  existingList[idx] = updated;
  writeLocalOrders(existingList);
  emitBroadcast({
    type: 'order_updated',
    order: updated,
    meta: {
      statusChanged,
      timeChanged,
      previousStatus: existing.status,
      previousMinutes: existing.estimatedMinutes,
    },
  });
  return updated;
}

export async function lookupOrderByCode(code: string): Promise<Order | null> {
  const cleaned = code.trim().toUpperCase();
  if (!cleaned) return null;

  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`);
    const data = await safeJson(res);
    if (res.ok && data?.order) {
      return data.order as Order;
    }
  } catch {
    // Fall through to local lookup
  }

  const local = readLocalOrders();
  return local.find((o) => o.code.toUpperCase() === cleaned || o.id.toUpperCase() === cleaned) || null;
}
