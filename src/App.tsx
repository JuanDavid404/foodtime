import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  ChevronRight,
  ClipboardList,
  Clock,
  Compass,
  Home,
  MapPin,
  Search,
  ShoppingBag,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  CartItem,
  DemoUser,
  FoodCategory,
  MenuItem,
  Order,
  OrderSSEPayload,
  OrderStatus,
  PromoOffer,
} from './types/foodtime';
import {
  FOOD_CATEGORIES,
  HERO_BANNER_IMAGE,
  MENU_ITEMS,
  PROMO_OFFERS,
} from './data/menuData';
import { DishCard } from './components/DishCard';
import { PromoCard } from './components/PromoCard';
import { ProductDetailView } from './components/ProductDetailView';
import { CartView } from './components/CartView';
import { YapeConfirmationOverlay } from './components/YapeConfirmationOverlay';
import { OrderTrackerView } from './components/OrderTrackerView';
import { AdminPanelView } from './components/AdminPanelView';
import { ProfileView } from './components/ProfileView';
import { NotificationStack } from './components/NotificationStack';
import { AuthModal } from './components/AuthModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  createOrder,
  getCachedLocalOrders,
  syncOrdersToLocalCache,
  updateOrder,
} from './services/orderService';

type AppView =
  | 'home'
  | 'explore'
  | 'detail'
  | 'cart'
  | 'orders'
  | 'profile'
  | 'admin';

const CART_STORAGE_KEY = 'foodtime_cart_v1';
const USER_STORAGE_KEY = 'foodtime_demo_user_v1';
const FAVORITES_STORAGE_KEY = 'foodtime_fav_dishes_v1';

const CATEGORY_THUMBS: Record<FoodCategory, string> = {
  CHIFA: '/src/assets/images/dish_chifa_chaufa_1796208658459.jpg',
  CALDOS: '/src/assets/images/dish_caldo_gallina_1796208659476.jpg',
  'POLLOS Y PARRILLAS': '/src/assets/images/dish_pollo_brasa_1796208661338.jpg',
  'PLATOS CRIOLLOS': '/src/assets/images/dish_lomo_saltado_1796208660998.jpg',
};

const STATUS_NOTIFICATIONS: Record<
  OrderStatus,
  { title: string; message: string; tone: AppNotification['tone'] }
> = {
  received: {
    title: 'Pedido recibido',
    message: 'Tu orden ingresó al sistema y espera confirmación.',
    tone: 'orange',
  },
  accepted: {
    title: 'Pedido aceptado',
    message: 'El restaurante confirmó tu pedido y asignó tiempo.',
    tone: 'emerald',
  },
  preparing: {
    title: 'Comida en preparación',
    message: 'Cocina ya está preparando tus platos al momento.',
    tone: 'orange',
  },
  ready: {
    title: '¡Pedido listo!',
    message: 'Tu orden está lista para entrega o recojo.',
    tone: 'emerald',
  },
  delivered: {
    title: 'Pedido entregado',
    message: 'Entrega confirmada. ¡Gracias por elegir FOODTIME!',
    tone: 'emerald',
  },
  rejected: {
    title: 'Pedido cancelado',
    message: 'El restaurante no pudo procesar este pedido.',
    tone: 'rose',
  },
};

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<AppView>('home');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | FoodCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<DemoUser | null>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as DemoUser) : null;
    } catch {
      return null;
    }
  });

  const [favoriteDishIds, setFavoriteDishIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : ['lomo-saltado', 'pollo-a-la-brasa'];
    } catch {
      return ['lomo-saltado', 'pollo-a-la-brasa'];
    }
  });

  const [favoritePromos, setFavoritePromos] = useState<string[]>(['promo-duo-brasa']);
  const [orders, setOrders] = useState<Order[]>(() => getCachedLocalOrders());
  const [sseConnected, setSseConnected] = useState(false);
  const [confirmingOrder, setConfirmingOrder] = useState<Order | null>(null);
  const [selectedTrackingCode, setSelectedTrackingCode] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationLog, setNotificationLog] = useState<AppNotification[]>([]);

  const exploreSearchRef = useRef<HTMLInputElement>(null);

  const pushNotification = useCallback(
    (notif: Omit<AppNotification, 'id' | 'createdAt'>) => {
      const created: AppNotification = {
        ...notif,
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      setNotifications((prev) => [created, ...prev].slice(0, 4));
      setNotificationLog((prev) => [created, ...prev].slice(0, 15));
      setUnreadCount((c) => c + 1);
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== created.id));
      }, 5200);
    },
    []
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteDishIds));
    } catch {
      // Ignore storage errors
    }
  }, [favoriteDishIds]);

  // Real-time SSE connection + BroadcastChannel sync + local cache persistence
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let isMounted = true;
    let wasConnected = false;
    let failedAttempts = 0;

    const channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('foodtime_orders') : null;

    const handleIncomingPayload = (payload: OrderSSEPayload) => {
      if (!isMounted) return;

      if (payload.type === 'init' && Array.isArray(payload.orders)) {
        setOrders((prev) => {
          const serverIds = new Set(payload.orders!.map((o) => o.id));
          const localOnly = prev.filter((o) => !serverIds.has(o.id));
          const merged = [...payload.orders!, ...localOnly].sort(
            (a, b) => b.createdAt - a.createdAt
          );
          syncOrdersToLocalCache(merged);
          return merged;
        });
        return;
      }

      if (payload.type === 'order_created' && payload.order) {
        const created = payload.order;
        setOrders((prev) => {
          const next = prev.some((o) => o.id === created.id) ? prev : [created, ...prev];
          syncOrdersToLocalCache(next);
          return next;
        });
        pushNotification({
          orderCode: created.code,
          title: 'Pedido recibido',
          message: `Orden ${created.code} registrada (${created.estimatedMinutes} min estimados).`,
          tone: 'orange',
          status: 'received',
        });
        return;
      }

      if (payload.type === 'order_updated' && payload.order) {
        const updated = payload.order;
        setOrders((prev) => {
          const next = prev.map((o) => (o.id === updated.id ? updated : o));
          syncOrdersToLocalCache(next);
          return next;
        });

        if (payload.meta?.timeChanged && !payload.meta?.statusChanged) {
          pushNotification({
            orderCode: updated.code,
            title: 'Tiempo estimado actualizado',
            message: `Cocina ajustó el tiempo del pedido ${updated.code} a ${updated.estimatedMinutes} min.`,
            tone: 'amber',
            status: 'time_update',
          });
        } else if (payload.meta?.statusChanged) {
          const info = STATUS_NOTIFICATIONS[updated.status];
          pushNotification({
            orderCode: updated.code,
            title: info.title,
            message: payload.meta.timeChanged
              ? `${info.message} Nuevo tiempo: ${updated.estimatedMinutes} min.`
              : info.message,
            tone: info.tone,
            status: updated.status,
          });
        }
      }
    };

    if (channel) {
      channel.onmessage = (event) => {
        if (event.data) {
          handleIncomingPayload(event.data as OrderSSEPayload);
        }
      };
    }

    const connectSSE = () => {
      if (!isMounted || typeof EventSource === 'undefined') return;
      eventSource = new EventSource('/api/orders/stream');

      eventSource.onopen = () => {
        if (isMounted) {
          wasConnected = true;
          failedAttempts = 0;
          setSseConnected(true);
        }
      };

      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as OrderSSEPayload;
          handleIncomingPayload(parsed);
        } catch {
          // Ignore keepalive lines
        }
      };

      eventSource.onerror = () => {
        if (!isMounted) return;
        setSseConnected(false);
        eventSource?.close();
        failedAttempts += 1;

        // Avoid endless 404 polling on static previews when backend SSE is absent
        if (!wasConnected && failedAttempts >= 3) {
          return;
        }
        const delay = Math.min(15000, 3000 * failedAttempts);
        reconnectTimer = window.setTimeout(connectSSE, delay);
      };
    };

    connectSSE();

    return () => {
      isMounted = false;
      eventSource?.close();
      channel?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [pushNotification]);

  const popularDishes = useMemo(() => MENU_ITEMS.filter((item) => item.popular), []);

  const filteredMenuItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.ingredients.some((ing) => ing.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, searchQuery]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const latestActiveOrder = orders.find(
    (o) => o.status !== 'delivered' && o.status !== 'rejected'
  );

  function navigateTo(nextView: AppView) {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDishDetail(item: MenuItem) {
    setPreviousView(view === 'detail' ? 'home' : view);
    setSelectedDish(item);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function addDishToCart(item: MenuItem, quantity: number, notes = '') {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (c) => c.itemId === item.id && (c.notes || '') === notes
      );
      if (existingIndex !== -1) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: Math.min(30, next[existingIndex].quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          quantity,
          prepMinutes: item.prepMinutes,
          image: item.image,
          artworkKey: item.artworkKey,
          notes: notes || undefined,
        },
      ];
    });
    pushNotification({
      orderCode: '',
      title: 'Agregado al carrito',
      message: `${quantity}x ${item.name} añadido a tu pedido.`,
      tone: 'orange',
    });
  }

  function addPromoToCart(promo: PromoOffer) {
    setCart((prev) => {
      const existingIndex = prev.findIndex((c) => c.itemId === promo.id);
      if (existingIndex !== -1) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: Math.min(20, next[existingIndex].quantity + 1),
        };
        return next;
      }
      return [
        ...prev,
        {
          itemId: promo.id,
          name: promo.title,
          category: 'PROMOCIÓN',
          price: promo.promoPrice,
          quantity: 1,
          prepMinutes: promo.prepMinutes,
          image: promo.image,
          isPromo: true,
        },
      ];
    });
    pushNotification({
      orderCode: '',
      title: 'Promoción agregada',
      message: `${promo.title} (S/ ${promo.promoPrice.toFixed(2)}) en tu carrito.`,
      tone: 'emerald',
    });
  }

  function updateCartQuantity(index: number, delta: number) {
    setCart((prev) => {
      const next = [...prev];
      const target = next[index];
      if (!target) return prev;
      const newQty = target.quantity + delta;
      if (newQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      next[index] = { ...target, quantity: Math.min(30, newQty) };
      return next;
    });
  }

  function removeCartItem(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleAdminUpdateOrder(
    orderId: string,
    payload: {
      status?: OrderStatus;
      estimatedMinutes?: number;
      rejectionReason?: string;
    }
  ) {
    const previous = orders.find((o) => o.id === orderId);
    const updated = await updateOrder(orderId, payload);
    if (!updated) {
      pushNotification({
        orderCode: '',
        title: 'Error al actualizar',
        message: 'No se pudo actualizar el pedido.',
        tone: 'rose',
      });
      return;
    }

    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));

    if (!sseConnected) {
      const statusChanged = previous ? updated.status !== previous.status : payload.status !== undefined;
      const timeChanged = previous
        ? updated.estimatedMinutes !== previous.estimatedMinutes
        : payload.estimatedMinutes !== undefined;

      if (timeChanged && !statusChanged) {
        pushNotification({
          orderCode: updated.code,
          title: 'Tiempo estimado actualizado',
          message: `Cocina ajustó el tiempo del pedido ${updated.code} a ${updated.estimatedMinutes} min.`,
          tone: 'amber',
          status: 'time_update',
        });
      } else if (statusChanged) {
        const info = STATUS_NOTIFICATIONS[updated.status];
        pushNotification({
          orderCode: updated.code,
          title: info.title,
          message: timeChanged
            ? `${info.message} Nuevo tiempo: ${updated.estimatedMinutes} min.`
            : info.message,
          tone: info.tone,
          status: updated.status,
        });
      }
    }
  }

  async function handleCreateDemoOrder() {
    const sampleA = MENU_ITEMS[0];
    const sampleB = MENU_ITEMS[7];
    try {
      const created = await createOrder({
        customerName: 'Cliente Demo',
        customerPhone: '987654321',
        deliveryMethod: 'delivery',
        deliveryAddress: 'Av. José Pardo 610, Miraflores',
        deliveryReference: 'Recepción edificio',
        items: [
          {
            itemId: sampleA.id,
            name: sampleA.name,
            category: sampleA.category,
            price: sampleA.price,
            quantity: 1,
            prepMinutes: sampleA.prepMinutes,
            image: sampleA.image,
          },
          {
            itemId: sampleB.id,
            name: sampleB.name,
            category: sampleB.category,
            price: sampleB.price,
            quantity: 1,
            prepMinutes: sampleB.prepMinutes,
            image: sampleB.image,
          },
        ],
      });
      setOrders((prev) => (prev.some((o) => o.id === created.id) ? prev : [created, ...prev]));
      setSelectedTrackingCode(created.code);
      if (!sseConnected) {
        pushNotification({
          orderCode: created.code,
          title: 'Pedido recibido',
          message: `Orden ${created.code} registrada (${created.estimatedMinutes} min estimados).`,
          tone: 'orange',
          status: 'received',
        });
      }
    } catch {
      pushNotification({
        orderCode: '',
        title: 'Error',
        message: 'No se pudo generar el pedido de prueba.',
        tone: 'rose',
      });
    }
  }

  function openCategoryInExplore(category: FoodCategory | 'ALL') {
    setSelectedCategory(category);
    navigateTo('explore');
  }

  const greetingName = user ? user.name.split(' ')[0] : 'Foodlover';

  const mobileTabs: {
    id: AppView;
    label: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'cart', label: 'Carrito', icon: ShoppingBag, badge: cartCount > 0 ? cartCount : undefined },
    {
      id: 'orders',
      label: 'Pedidos',
      icon: ClipboardList,
      badge: latestActiveOrder ? 1 : undefined,
    },
    { id: 'explore', label: 'Explorar', icon: Compass },
    { id: 'profile', label: 'Perfil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-zinc-900 pb-24 md:pb-10">
      <OfflineIndicator />

      {/* Desktop Top Bar (3 clean zones) */}
      <header className="sticky top-0 z-40 hidden border-b border-zinc-200/70 bg-white/95 backdrop-blur-md md:block">
        <div className="mx-auto flex h-17 max-w-7xl items-center justify-between gap-8 px-6 lg:px-8">
          {/* Zone 1: Brand Logo */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-label="FOODTIME Inicio"
            className="flex shrink-0 items-center rounded-xl transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-orange-500"
          >
            <img
              src="/assets/aistudio/image_f53474c3.png"
              alt="FOODTIME"
              className="h-12 w-auto object-contain"
            />
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="flex items-center gap-7 text-sm font-medium text-zinc-600">
            {(
              [
                { id: 'home', label: 'Inicio' },
                { id: 'explore', label: 'Explorar' },
                { id: 'orders', label: 'Pedidos' },
                { id: 'admin', label: 'Restaurante' },
              ] as { id: AppView; label: string }[]
            ).map((nav) => {
              const active = view === nav.id || (nav.id === 'explore' && view === 'detail');
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => navigateTo(nav.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'font-bold text-zinc-900' : 'hover:text-zinc-900'
                  }`}
                >
                  {nav.label}
                  {active && (
                    <motion.span
                      layoutId="desktopNavUnderline"
                      className="absolute right-0 -bottom-0.5 left-0 h-0.5 rounded-full bg-orange-500"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: PWA Install, Notifications, Profile & Cart */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={() => {
                setIsNotifDrawerOpen((v) => !v);
                setUnreadCount(0);
              }}
              aria-label="Notificaciones"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-orange-500 px-1 font-mono text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4 text-orange-600" />
              <span>{user ? user.name.split(' ')[0] : 'Perfil'}</span>
            </button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => navigateTo('cart')}
              aria-label="Ir al carrito"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF5A1F] to-[#EA480F] px-4 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Carrito</span>
              <span className="font-mono tabular-nums">({cartCount})</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Mobile Native-Style App Header */}
      {view !== 'detail' && (
        <header className="sticky top-0 z-40 border-b border-zinc-200/60 bg-[#FAF8F5]/95 px-4 py-3 backdrop-blur-md md:hidden">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <img
                src="/assets/aistudio/image_f53474c3.png"
                alt="FOODTIME"
                className="h-10 w-auto shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-zinc-900">
                  ¡Hola, {greetingName}!
                </p>
                <p className="flex items-center gap-1 truncate text-[11px] font-medium text-orange-600">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>Lima · Recojo o Delivery</span>
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigateTo('explore');
                  setTimeout(() => exploreSearchRef.current?.focus(), 140);
                }}
                aria-label="Buscar platos"
                className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 transition active:scale-95"
              >
                <Search className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsNotifDrawerOpen((v) => !v);
                  setUnreadCount(0);
                }}
                aria-label="Ver notificaciones"
                className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 transition active:scale-95"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-orange-600 px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Notifications Popover */}
      <AnimatePresence>
        {isNotifDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNotifDrawerOpen(false)}
              className="fixed inset-0 bg-zinc-950/35 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              className="relative z-10 mt-14 h-fit max-h-[75vh] w-full max-w-sm overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xl mx-4 sm:mx-0"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h2 className="font-display text-base font-bold text-zinc-900">
                  Notificaciones en vivo
                </h2>
                <button
                  type="button"
                  onClick={() => setIsNotifDrawerOpen(false)}
                  aria-label="Cerrar notificaciones"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {notificationLog.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Aquí verás cada actualización de tus pedidos en tiempo real.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {notificationLog.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-2xl border border-zinc-100 bg-[#FAF8F5] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-zinc-900">{item.title}</span>
                        {item.orderCode && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTrackingCode(item.orderCode);
                              setIsNotifDrawerOpen(false);
                              navigateTo('orders');
                            }}
                            className="font-mono font-bold text-orange-600 hover:underline"
                          >
                            {item.orderCode}
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-zinc-600">{item.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main>
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl space-y-8 px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8"
            >
              {/* Search Bar on Home */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold text-orange-600">
                    ¡Hola, {greetingName}! · Cocina peruana y chifa al momento
                  </p>
                </div>
                <div className="relative w-full sm:max-w-md">
                  <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-orange-500" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim()) {
                        navigateTo('explore');
                      }
                    }}
                    placeholder="Buscar chaufa, caldo de gallina, lomo..."
                    aria-label="Buscar comida en FOODTIME"
                    className="h-12 w-full rounded-2xl border border-zinc-200/80 bg-white pr-10 pl-11 text-sm text-zinc-900 shadow-xs placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute top-1/2 right-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Search Results Live Preview if user types on Home */}
              {searchQuery.trim().length > 0 && (
                <section className="rounded-3xl border border-orange-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-zinc-900">
                      Resultados para "{searchQuery}" ({filteredMenuItems.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo('explore')}
                      className="text-xs font-bold text-orange-600 hover:underline"
                    >
                      Ver todos en Explorar
                    </button>
                  </div>
                  {filteredMenuItems.length === 0 ? (
                    <p className="mt-3 text-sm text-zinc-500">
                      No encontramos platos con ese nombre. Prueba con "chaufa", "caldo" o "pollo".
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredMenuItems.slice(0, 6).map((item, idx) => (
                        <DishCard
                          key={item.id}
                          item={item}
                          index={idx}
                          onSelect={openDishDetail}
                          onAdd={(dish, qty) => addDishToCart(dish, qty)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Hero Promotional Banner */}
              <section className="overflow-hidden rounded-[2rem] border border-orange-100 bg-white shadow-sm lg:grid lg:grid-cols-12">
                <div className="flex flex-col justify-center bg-gradient-to-br from-[#FF5E24] via-[#F2470F] to-[#D43304] p-7 text-white sm:p-10 lg:col-span-6 lg:p-12">
                  <h1
                    style={{ textWrap: 'balance' }}
                    className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl"
                  >
                    ¡Bienvenido a FOODTIME! Tu comida favorita, sin esperas innecesarias
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-orange-50 sm:text-base">
                    Pide fácilmente, conoce el tiempo real de preparación y sigue cada etapa desde tu celular o computadora.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => openCategoryInExplore('ALL')}
                      className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-orange-600 shadow-lg shadow-black/15 transition hover:bg-orange-50"
                    >
                      <span>Explorar menú</span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>

                    {latestActiveOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTrackingCode(latestActiveOrder.code);
                          navigateTo('orders');
                        }}
                        className="inline-flex h-12 items-center gap-2 rounded-full border border-white/35 bg-white/15 px-5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
                      >
                        <Clock className="h-4 w-4" />
                        <span>Seguir {latestActiveOrder.code}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative min-h-[220px] bg-zinc-200 lg:col-span-6">
                  <img
                    src={HERO_BANNER_IMAGE}
                    alt="Mesa gastronómica FOODTIME"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover lg:absolute lg:inset-0"
                  />
                </div>
              </section>

              {/* Circular Categories Strip (Inspired by Reference Screen 1) */}
              <section aria-labelledby="home-categories-heading">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="h-5 w-1 rounded-full bg-orange-500" aria-hidden="true" />
                    <h2
                      id="home-categories-heading"
                      className="font-display text-xl font-extrabold text-zinc-900"
                    >
                      Categorías
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategoryInExplore('ALL')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                  >
                    <span>Ver todo</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-3 sm:gap-6">
                  {FOOD_CATEGORIES.map((cat) => (
                    <motion.button
                      key={cat.id}
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={() => openCategoryInExplore(cat.id)}
                      className="group flex flex-col items-center gap-2 text-center"
                    >
                      <div className="h-18 w-18 overflow-hidden rounded-full border-2 border-white bg-white p-1 shadow-md transition group-hover:border-orange-400 group-hover:shadow-orange-500/15 sm:h-24 sm:w-24">
                        <img
                          src={CATEGORY_THUMBS[cat.id]}
                          alt={cat.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                      </div>
                      <span className="text-xs font-bold text-zinc-800 group-hover:text-orange-600 sm:text-sm">
                        {cat.label}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </section>

              {/* Redesigned Intense Orange Promotions */}
              <section id="promociones" aria-labelledby="home-promos-heading">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="h-5 w-1 rounded-full bg-orange-500" aria-hidden="true" />
                    <h2
                      id="home-promos-heading"
                      className="font-display text-xl font-extrabold text-zinc-900"
                    >
                      Promociones FOODTIME
                    </h2>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {PROMO_OFFERS.map((promo, i) => (
                    <PromoCard
                      key={promo.id}
                      promo={promo}
                      index={i}
                      isFavorite={favoritePromos.includes(promo.id)}
                      onToggleFavorite={(id) => {
                        setFavoritePromos((prev) =>
                          prev.includes(id)
                            ? prev.filter((item) => item !== id)
                            : [...prev, id]
                        );
                      }}
                      onOrderPromo={addPromoToCart}
                    />
                  ))}
                </div>
              </section>

              {/* Platos Populares */}
              <section aria-labelledby="home-popular-heading">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="h-5 w-1 rounded-full bg-orange-500" aria-hidden="true" />
                    <h2
                      id="home-popular-heading"
                      className="font-display text-xl font-extrabold text-zinc-900"
                    >
                      Platos populares
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCategoryInExplore('ALL')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                  >
                    <span>Carta completa</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {popularDishes.map((item, idx) => (
                    <DishCard
                      key={item.id}
                      item={item}
                      index={idx}
                      onSelect={openDishDetail}
                      onAdd={(dish, qty) => addDishToCart(dish, qty)}
                    />
                  ))}
                </div>
              </section>
            </motion.div>
          )}

          {view === 'explore' && (
            <motion.section
              key="explore"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
            >
              <div className="flex flex-col gap-4 border-b border-zinc-200/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-xs font-semibold text-orange-600">
                    Carta completa · {MENU_ITEMS.length} especialidades
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
                    Explorar menú
                  </h1>
                </div>

                <div className="relative w-full lg:w-88">
                  <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-orange-500" />
                  <input
                    ref={exploreSearchRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar arroz chaufa, lomo, caldo..."
                    aria-label="Buscar platos en el menú"
                    className="h-12 w-full rounded-2xl border border-zinc-200 bg-white pr-10 pl-11 text-sm text-zinc-900 shadow-xs placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute top-1/2 right-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Animated Category Selector */}
              <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`relative rounded-2xl px-4 py-2.5 text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    selectedCategory === 'ALL'
                      ? 'text-white'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {selectedCategory === 'ALL' && (
                    <motion.span
                      layoutId="exploreCategoryPill"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-zinc-900"
                    />
                  )}
                  <span className="relative z-10">Todos ({MENU_ITEMS.length})</span>
                </button>

                {FOOD_CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`relative rounded-2xl px-4 py-2.5 text-xs font-bold transition whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'text-white'
                          : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="exploreCategoryPill"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          className="absolute inset-0 rounded-2xl bg-orange-500"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedCategory !== 'ALL' && (
                <p className="mt-2.5 text-sm text-zinc-500">
                  {FOOD_CATEGORIES.find((c) => c.id === selectedCategory)?.tagline}
                </p>
              )}

              {filteredMenuItems.length === 0 ? (
                <div className="mt-10 rounded-3xl border border-zinc-200 bg-white px-6 py-14 text-center">
                  <UtensilsCrossed className="mx-auto h-9 w-9 text-zinc-400" />
                  <h2 className="mt-3 font-display text-lg font-bold text-zinc-900">
                    No encontramos platos con "{searchQuery}"
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    Prueba con otro término o restablece los filtros.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('ALL');
                    }}
                    className="mt-5 rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-bold text-white"
                  >
                    Ver toda la carta
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredMenuItems.map((item, idx) => (
                    <DishCard
                      key={item.id}
                      item={item}
                      index={idx}
                      onSelect={openDishDetail}
                      onAdd={(dish, qty) => addDishToCart(dish, qty)}
                    />
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {view === 'detail' && selectedDish && (
            <ProductDetailView
              key={`detail-${selectedDish.id}`}
              item={selectedDish}
              isFavorite={favoriteDishIds.includes(selectedDish.id)}
              onToggleFavorite={(id) => {
                setFavoriteDishIds((prev) =>
                  prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
                );
              }}
              onBack={() => navigateTo(previousView === 'detail' ? 'home' : previousView)}
              onAddToCart={(dish, qty, notes) => addDishToCart(dish, qty, notes)}
            />
          )}

          {view === 'cart' && (
            <CartView
              key="cart"
              items={cart}
              user={user}
              onBackToMenu={() => navigateTo('explore')}
              onUpdateQuantity={updateCartQuantity}
              onRemoveItem={removeCartItem}
              onClearCart={() => setCart([])}
              onOrderConfirmed={(createdOrder) => {
                setOrders((prev) => {
                  if (prev.some((o) => o.id === createdOrder.id)) return prev;
                  return [createdOrder, ...prev];
                });
                setSelectedTrackingCode(createdOrder.code);
                setConfirmingOrder(createdOrder);
                if (!sseConnected) {
                  pushNotification({
                    orderCode: createdOrder.code,
                    title: 'Pedido recibido',
                    message: `Orden ${createdOrder.code} registrada (${createdOrder.estimatedMinutes} min estimados).`,
                    tone: 'orange',
                    status: 'received',
                  });
                }
              }}
            />
          )}

          {view === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <OrderTrackerView
                orders={orders}
                selectedOrderCode={selectedTrackingCode}
                onSelectOrderCode={(code) => setSelectedTrackingCode(code)}
                onBackToMenu={() => navigateTo('home')}
              />
            </motion.div>
          )}

          {view === 'profile' && (
            <ProfileView
              key="profile"
              user={user}
              orders={orders}
              favoriteDishIds={favoriteDishIds}
              onOpenAuth={() => setIsAuthOpen(true)}
              onLogout={() => setUser(null)}
              onOpenAdmin={() => navigateTo('admin')}
              onSelectOrder={(code) => {
                setSelectedTrackingCode(code);
                navigateTo('orders');
              }}
              onSelectDish={openDishDetail}
            />
          )}

          {view === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <AdminPanelView
                orders={orders}
                sseConnected={sseConnected}
                onUpdateOrder={handleAdminUpdateOrder}
                onCreateDemoOrder={handleCreateDemoOrder}
                onOpenTracking={(code) => {
                  setSelectedTrackingCode(code);
                  navigateTo('orders');
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Desktop Footer */}
      <footer className="mt-16 hidden border-t border-zinc-200/80 bg-white md:block">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center lg:px-8">
          <div>
            <img
              src="/assets/aistudio/image_f53474c3.png"
              alt="FOODTIME"
              className="h-14 w-auto object-contain"
            />
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-500">
              <MapPin className="h-3.5 w-3.5 text-zinc-400" />
              <span>Av. Gastronómica 420, Lima · Atención de 11:30 a 23:00</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-zinc-600">
            <button type="button" onClick={() => navigateTo('home')} className="hover:text-orange-600">
              Inicio
            </button>
            <button type="button" onClick={() => navigateTo('explore')} className="hover:text-orange-600">
              Explorar menú
            </button>
            <button type="button" onClick={() => navigateTo('orders')} className="hover:text-orange-600">
              Seguimiento
            </button>
            <button type="button" onClick={() => navigateTo('admin')} className="hover:text-orange-600">
              Panel Restaurante
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Orange Bottom Navigation Bar (5 exact tabs) */}
      <nav
        aria-label="Navegación inferior móvil"
        className="fixed right-3 bottom-3 left-3 z-40 grid h-17 grid-cols-5 items-center rounded-3xl bg-gradient-to-r from-[#FF5A1F] to-[#E8440A] px-1.5 shadow-[0_10px_28px_rgba(234,72,15,0.38)] md:hidden"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            view === tab.id ||
            (tab.id === 'explore' && view === 'detail') ||
            (tab.id === 'profile' && view === 'admin');

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.id)}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl transition active:scale-95"
            >
              {isActive && (
                <motion.span
                  layoutId="mobileOrangeNavPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-1 inset-y-1.5 rounded-2xl bg-white shadow-sm"
                />
              )}

              <div className="relative z-10 flex items-center justify-center">
                <Icon
                  className={`h-5 w-5 transition-colors ${
                    isActive ? 'text-orange-600' : 'text-white/90'
                  }`}
                />
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-extrabold ${
                      isActive
                        ? 'bg-orange-600 text-white'
                        : 'bg-white text-orange-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>

              <span
                className={`relative z-10 text-[10px] font-bold tracking-tight transition-colors ${
                  isActive ? 'text-orange-600' : 'text-white/95'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Yape-style Confirmation Overlay */}
      <YapeConfirmationOverlay
        order={confirmingOrder}
        onProceedToTracking={(confirmed) => {
          setConfirmingOrder(null);
          setSelectedTrackingCode(confirmed.code);
          navigateTo('orders');
        }}
      />

      {/* Demo Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        currentUser={user}
        onClose={() => setIsAuthOpen(false)}
        onLogin={(loggedUser) => {
          setUser(loggedUser);
          if (loggedUser.role === 'admin') {
            navigateTo('admin');
          }
        }}
        onLogout={() => setUser(null)}
      />

      {/* Live Floating Notifications */}
      <NotificationStack
        notifications={notifications}
        onDismiss={dismissNotification}
        onSelectOrder={(code) => {
          setSelectedTrackingCode(code);
          navigateTo('orders');
        }}
      />
    </div>
  );
}
