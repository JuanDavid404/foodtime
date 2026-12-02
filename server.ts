import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import type { CartItem, DeliveryMethod, Order, OrderSSEPayload, OrderStatus } from './src/types/foodtime.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, '.data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

let orders: Order[] = [];
const sseClients = new Set<Response>();

function loadOrdersFromDisk(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(ORDERS_FILE)) {
      const raw = fs.readFileSync(ORDERS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        orders = parsed;
      }
    }
  } catch (err) {
    console.warn('No se pudo cargar el historial local de pedidos, iniciando vacío:', err);
    orders = [];
  }
}

function saveOrdersToDisk(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf-8');
  } catch (err) {
    console.warn('No se pudo guardar pedidos en disco:', err);
  }
}

function broadcastSSE(payload: OrderSSEPayload): void {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

function generateOrderCode(): string {
  const existingCodes = new Set(orders.map((o) => o.code));
  for (let i = 0; i < 25; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `FT-${num}`;
    if (!existingCodes.has(code)) {
      return code;
    }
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

const VALID_STATUSES: OrderStatus[] = [
  'received',
  'accepted',
  'preparing',
  'ready',
  'delivered',
  'rejected',
];

async function startServer() {
  loadOrdersFromDisk();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: 'demo-local-sse',
      activeConnections: sseClients.size,
      totalOrders: orders.length,
      capabilities: {
        realTimeSync: 'Server-Sent Events (SSE) + BroadcastChannel en vivo',
        persistence: 'Almacenamiento local en servidor (.data/orders.json)',
        cloudDatabase: 'Pendiente (Firebase/Supabase no configurado)',
        paymentGateway: 'Simulado en modo demostración',
      },
    });
  });

  app.get('/api/orders/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);

    const initPayload: OrderSSEPayload = {
      type: 'init',
      orders: [...orders].sort((a, b) => b.createdAt - a.createdAt),
    };
    res.write(`data: ${JSON.stringify(initPayload)}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.get('/api/orders', (_req: Request, res: Response) => {
    res.json({
      orders: [...orders].sort((a, b) => b.createdAt - a.createdAt),
    });
  });

  app.get('/api/orders/:codeOrId', (req: Request, res: Response) => {
    const key = String(req.params.codeOrId || '').trim().toUpperCase();
    const found = orders.find(
      (o) => o.code.toUpperCase() === key || o.id.toUpperCase() === key
    );
    if (!found) {
      res.status(404).json({ error: 'No se encontró ningún pedido con ese código.' });
      return;
    }
    res.json({ order: found });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const customerEmail = body.customerEmail ? String(body.customerEmail).trim() : undefined;
    const deliveryMethod: DeliveryMethod =
      body.deliveryMethod === 'delivery' ? 'delivery' : 'pickup';
    const deliveryAddress = body.deliveryAddress ? String(body.deliveryAddress).trim() : undefined;
    const deliveryReference = body.deliveryReference
      ? String(body.deliveryReference).trim()
      : undefined;
    const rawItems: CartItem[] = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Ingresa tu nombre completo para confirmar el pedido.' });
      return;
    }
    if (!/^\d{9}$/.test(customerPhone.replace(/\s+/g, ''))) {
      res.status(400).json({ error: 'Ingresa un número de celular válido de 9 dígitos.' });
      return;
    }
    if (deliveryMethod === 'delivery' && (!deliveryAddress || deliveryAddress.length < 5)) {
      res.status(400).json({ error: 'Ingresa la dirección de entrega para el delivery.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Tu carrito está vacío.' });
      return;
    }

    const sanitizedItems: CartItem[] = rawItems.map((item) => ({
      itemId: String(item.itemId || '').slice(0, 64),
      name: String(item.name || 'Plato').slice(0, 100),
      category: String(item.category || 'MENÚ').slice(0, 60),
      price: Math.max(0, Number(item.price) || 0),
      quantity: Math.max(1, Math.min(50, Math.round(Number(item.quantity) || 1))),
      prepMinutes: Math.max(5, Math.min(90, Math.round(Number(item.prepMinutes) || 15))),
      image: item.image ? String(item.image) : undefined,
      artworkKey: item.artworkKey ? String(item.artworkKey) : undefined,
      notes: item.notes ? String(item.notes).slice(0, 200) : undefined,
      isPromo: Boolean(item.isPromo),
    }));

    const subtotal = Number(
      sanitizedItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
    );
    const deliveryFee = deliveryMethod === 'delivery' ? (subtotal >= 60 ? 0 : 5) : 0;
    const total = Number((subtotal + deliveryFee).toFixed(2));
    const estimatedMinutes = computeEstimatedMinutes(sanitizedItems);
    const now = Date.now();

    const newOrder: Order = {
      id: `ord_${now}_${Math.random().toString(36).slice(2, 7)}`,
      code: generateOrderCode(),
      customerName,
      customerPhone: customerPhone.replace(/\s+/g, ''),
      customerEmail,
      deliveryMethod,
      deliveryAddress: deliveryMethod === 'delivery' ? deliveryAddress : undefined,
      deliveryReference: deliveryMethod === 'delivery' ? deliveryReference : undefined,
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

    orders.unshift(newOrder);
    saveOrdersToDisk();
    broadcastSSE({
      type: 'order_created',
      order: newOrder,
    });

    res.status(201).json({ order: newOrder });
  });

  app.patch('/api/orders/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const index = orders.findIndex((o) => o.id === id || o.code === id);
    if (index === -1) {
      res.status(404).json({ error: 'Pedido no encontrado.' });
      return;
    }

    const existing = orders[index];
    const body = req.body ?? {};
    const now = Date.now();

    const nextStatus: OrderStatus = VALID_STATUSES.includes(body.status)
      ? body.status
      : existing.status;

    const statusChanged = nextStatus !== existing.status;
    const hasMinutesInput =
      typeof body.estimatedMinutes === 'number' && !Number.isNaN(body.estimatedMinutes);
    const nextMinutes = hasMinutesInput
      ? Math.max(1, Math.min(180, Math.round(body.estimatedMinutes)))
      : existing.estimatedMinutes;
    const timeChanged = hasMinutesInput && nextMinutes !== existing.estimatedMinutes;

    let prepStartedAt = existing.prepStartedAt;
    let prepTargetAt = existing.prepTargetAt;
    let lastTimeChangeByAdminAt = existing.lastTimeChangeByAdminAt;

    if (nextStatus === 'accepted' || nextStatus === 'preparing') {
      if (!prepStartedAt || statusChanged && existing.status === 'received') {
        prepStartedAt = now;
        prepTargetAt = now + nextMinutes * 60_000;
      }
      if (timeChanged) {
        prepStartedAt = now;
        prepTargetAt = now + nextMinutes * 60_000;
        lastTimeChangeByAdminAt = now;
      }
    } else if (nextStatus === 'received') {
      if (timeChanged) {
        lastTimeChangeByAdminAt = now;
      }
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
        rejected: body.rejectionReason
          ? `Pedido rechazado: ${String(body.rejectionReason).slice(0, 160)}`
          : 'Pedido rechazado por el restaurante.',
      };
      history.push({
        status: nextStatus,
        timestamp: now,
        note: noteMap[nextStatus],
      });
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
          ? String(body.rejectionReason || existing.rejectionReason || 'Sin disponibilidad en cocina').slice(0, 180)
          : existing.rejectionReason,
      history,
    };

    orders[index] = updated;
    saveOrdersToDisk();

    broadcastSSE({
      type: 'order_updated',
      order: updated,
      meta: {
        statusChanged,
        timeChanged,
        previousStatus: existing.status,
        previousMinutes: existing.estimatedMinutes,
      },
    });

    res.json({ order: updated });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FOODTIME server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
