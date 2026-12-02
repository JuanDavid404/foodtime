import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Bike,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react';
import type { CartItem, DeliveryMethod, DemoUser, Order } from '../types/foodtime';
import { DishVisual } from './DishVisual';
import { createOrder } from '../services/orderService';

interface CartViewProps {
  items: CartItem[];
  user: DemoUser | null;
  onBackToMenu: () => void;
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onOrderConfirmed: (order: Order) => void;
}

export function CartView({
  items,
  user,
  onBackToMenu,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
}: CartViewProps) {
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryReference, setDeliveryReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerPhone((prev) => prev || user.phone);
      setCustomerEmail((prev) => prev || user.email);
      if (user.defaultAddress) {
        setDeliveryAddress((prev) => prev || user.defaultAddress || '');
      }
    }
  }, [user]);

  const subtotal = Number(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );
  const deliveryFee = deliveryMethod === 'delivery' ? (subtotal >= 60 ? 0 : 5) : 0;
  const total = Number((subtotal + deliveryFee).toFixed(2));
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const estimatedBaseMinutes =
    items.length > 0
      ? Math.min(
          65,
          Math.max(...items.map((i) => i.prepMinutes)) +
            (totalCount > 3 ? Math.min(12, (totalCount - 3) * 2) : 0)
        )
      : 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\s+/g, '');
    const cleanAddress = deliveryAddress.trim();

    if (items.length === 0) {
      setError('Agrega al menos un plato a tu carrito antes de continuar.');
      return;
    }
    if (cleanName.length < 2) {
      setError('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!/^\d{9}$/.test(cleanPhone)) {
      setError('Ingresa un número de celular válido de 9 dígitos (ej. 987654321).');
      return;
    }
    if (deliveryMethod === 'delivery' && cleanAddress.length < 5) {
      setError('Ingresa una dirección válida para el delivery a domicilio.');
      return;
    }

    setIsSubmitting(true);
    try {
      const createdOrder = await createOrder({
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerEmail: customerEmail.trim() || undefined,
        deliveryMethod,
        deliveryAddress: deliveryMethod === 'delivery' ? cleanAddress : undefined,
        deliveryReference:
          deliveryMethod === 'delivery' && deliveryReference.trim()
            ? deliveryReference.trim()
            : undefined,
        items,
      });

      onClearCart();
      onOrderConfirmed(createdOrder);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error de conexión al confirmar el pedido. Intenta nuevamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-8"
    >
      <div className="flex items-center justify-between border-b border-zinc-200/80 pb-5">
        <div>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition hover:text-orange-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Seguir explorando</span>
          </button>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            Tu carrito
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm">
            {totalCount === 0
              ? 'No tienes platos seleccionados todavía'
              : `${totalCount} ${totalCount === 1 ? 'plato seleccionado' : 'platos seleccionados'} · Preparación est. ${estimatedBaseMinutes} min`}
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-zinc-200 bg-white px-6 py-16 text-center shadow-xs">
          <div className="mx-auto flex h-18 w-18 items-center justify-center rounded-3xl bg-orange-50 text-orange-500">
            <ShoppingBag className="h-9 w-9" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-zinc-900">
            Tu carrito está vacío
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-zinc-500">
            Agrega platos de Chifa, Caldos, Pollos y Parrillas o Platos Criollos para hacer tu pedido.
          </p>
          <button
            type="button"
            onClick={onBackToMenu}
            className="mt-6 rounded-2xl bg-gradient-to-r from-[#FF5A1F] to-[#EA480F] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700 active:scale-95"
          >
            Explorar el menú
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Cart Products List */}
          <div className="space-y-3.5 lg:col-span-7">
            <AnimatePresence initial={false}>
              {items.map((item, idx) => (
                <motion.div
                  key={`${item.itemId}-${item.notes || 'plain'}-${idx}`}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 24 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center gap-4 rounded-3xl border border-zinc-200/80 bg-white p-3.5 shadow-xs sm:p-4"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-zinc-100 sm:h-24 sm:w-24">
                    <DishVisual
                      image={item.image}
                      artworkKey={item.artworkKey}
                      name={item.name}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-orange-600">
                          {item.category}
                        </p>
                        <h3 className="truncate font-display text-base font-bold text-zinc-900 sm:text-lg">
                          {item.name}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        aria-label={`Eliminar ${item.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.notes && (
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        Nota: {item.notes}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-base font-extrabold text-zinc-900 tabular-nums">
                          S/ {(item.price * item.quantity).toFixed(2)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="ml-2 font-mono text-[11px] text-zinc-400 tabular-nums">
                            (S/ {item.price.toFixed(2)} c/u)
                          </span>
                        )}
                      </div>

                      <div className="flex items-center rounded-xl border border-zinc-200 bg-[#FAF8F5] p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(idx, -1)}
                          aria-label="Disminuir cantidad"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 transition hover:bg-white active:scale-95"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm font-bold text-zinc-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(idx, 1)}
                          aria-label="Aumentar cantidad"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 transition hover:bg-white active:scale-95"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Right Column: Delivery, Customer Info & Summary */}
          <div className="lg:col-span-5">
            <div className="space-y-5 rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Método de entrega
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pickup')}
                    className={`flex h-12 items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-bold transition ${
                      deliveryMethod === 'pickup'
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-zinc-200 bg-[#FAF8F5] text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <Store className="h-4 w-4 shrink-0" />
                    <span>Recojo en local</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('delivery')}
                    className={`flex h-12 items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-bold transition ${
                      deliveryMethod === 'delivery'
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-zinc-200 bg-[#FAF8F5] text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <Bike className="h-4 w-4 shrink-0" />
                    <span>Delivery</span>
                  </button>
                </div>
                {deliveryMethod === 'delivery' && (
                  <p className="mt-2 text-xs text-zinc-500">
                    {subtotal >= 60
                      ? 'Envío gratis aplicado por superar S/ 60.00.'
                      : 'Delivery S/ 5.00 · Gratis desde S/ 60.00.'}
                  </p>
                )}
              </div>

              <div className="space-y-3 border-t border-zinc-100 pt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Tus datos
                </p>

                <div>
                  <label htmlFor="cart-name" className="block text-xs font-medium text-zinc-600">
                    Nombre completo *
                  </label>
                  <input
                    id="cart-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Valeria Paredes"
                    className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cart-phone" className="block text-xs font-medium text-zinc-600">
                      Celular (9 dígitos) *
                    </label>
                    <input
                      id="cart-phone"
                      type="tel"
                      required
                      maxLength={9}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="987654321"
                      className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cart-email" className="block text-xs font-medium text-zinc-600">
                      Correo (opcional)
                    </label>
                    <input
                      id="cart-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {deliveryMethod === 'delivery' && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <div>
                      <label htmlFor="cart-address" className="block text-xs font-medium text-zinc-600">
                        Dirección de entrega *
                      </label>
                      <input
                        id="cart-address"
                        type="text"
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Av. Larco 450, Dpto 302, Miraflores"
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="cart-ref" className="block text-xs font-medium text-zinc-600">
                        Referencia (opcional)
                      </label>
                      <input
                        id="cart-ref"
                        type="text"
                        value={deliveryReference}
                        onChange={(e) => setDeliveryReference(e.target.value)}
                        placeholder="Frente al parque, timbre 302"
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </motion.div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Totals Summary */}
              <div className="space-y-2 border-t border-zinc-100 pt-4 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-medium tabular-nums">
                    S/ {subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Costo de delivery</span>
                  <span className="font-mono font-medium tabular-nums">
                    {deliveryFee === 0 ? 'Gratis' : `S/ ${deliveryFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-100 pt-3 text-lg font-extrabold text-zinc-900">
                  <span>Total del pedido</span>
                  <span className="font-mono text-orange-600 tabular-nums">
                    S/ {total.toFixed(2)}
                  </span>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isSubmitting}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF5A1F] to-[#EA480F] px-6 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Procesando pedido...</span>
                  </>
                ) : (
                  <span>Continuar con mi pedido · S/ {total.toFixed(2)}</span>
                )}
              </motion.button>
              <p className="text-center text-[11px] text-zinc-400">
                Modo demo funcional: pago simulado sin cargo real.
              </p>
            </div>
          </div>
        </form>
      )}
    </motion.section>
  );
}
