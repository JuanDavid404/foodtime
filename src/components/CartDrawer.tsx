import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bike,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, DeliveryMethod, DemoUser, Order } from '../types/foodtime';
import { DishVisual } from './DishVisual';
import { createOrder } from '../services/orderService';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  user: DemoUser | null;
  onClose: () => void;
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onOrderConfirmed: (order: Order) => void;
}

export function CartDrawer({
  isOpen,
  items,
  user,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderConfirmed,
}: CartDrawerProps) {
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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
      setError('Agrega al menos un plato a tu carrito antes de confirmar.');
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
      onClose();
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
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Carrito de compras"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-900">Tu pedido</h2>
                <p className="text-xs text-zinc-500">
                  {totalCount === 0
                    ? 'Aún no has agregado platos'
                    : `${totalCount} ${totalCount === 1 ? 'producto' : 'productos'} · Est. ${estimatedBaseMinutes} min`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar carrito"
                className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
                  <ShoppingBag className="h-8 w-8" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-zinc-900">
                  Tu carrito está vacío
                </h3>
                <p className="mt-1.5 text-sm text-zinc-500">
                  Explora nuestras especialidades en Chifa, Caldos, Parrillas y Platos Criollos.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 active:scale-95"
                >
                  Explorar menú
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
                <div className="custom-scrollbar flex-1 space-y-6 overflow-y-auto px-6 py-5">
                  {/* Items List */}
                  <div className="space-y-3">
                    <AnimatePresence initial={false}>
                      {items.map((item, idx) => (
                        <motion.div
                          key={`${item.itemId}-${item.notes || 'plain'}-${idx}`}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 24 }}
                          transition={{ duration: 0.18 }}
                          className="flex items-start gap-3.5 rounded-2xl border border-zinc-100 bg-zinc-50/70 p-3"
                        >
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                            <DishVisual
                              image={item.image}
                              artworkKey={item.artworkKey}
                              name={item.name}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="truncate text-sm font-semibold text-zinc-900">
                                {item.name}
                              </h4>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(idx)}
                                aria-label={`Eliminar ${item.name}`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {item.notes && (
                              <p className="mt-0.5 truncate text-xs text-zinc-500">
                                Nota: {item.notes}
                              </p>
                            )}

                            <div className="mt-2.5 flex items-center justify-between">
                              <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                                S/ {(item.price * item.quantity).toFixed(2)}
                              </span>

                              <div className="flex items-center rounded-lg border border-zinc-200 bg-white">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQuantity(idx, -1)}
                                  aria-label="Disminuir cantidad"
                                  className="flex h-8 w-8 items-center justify-center text-zinc-600 transition hover:bg-zinc-100"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQuantity(idx, 1)}
                                  aria-label="Aumentar cantidad"
                                  className="flex h-8 w-8 items-center justify-center text-zinc-600 transition hover:bg-zinc-100"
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

                  {/* Delivery method selector */}
                  <div className="border-t border-zinc-100 pt-5">
                    <p className="text-xs font-semibold tracking-wide text-zinc-700">
                      Método de entrega
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('pickup')}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition active:scale-98 ${
                          deliveryMethod === 'pickup'
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <Store className="h-4 w-4 shrink-0" />
                        <span className="whitespace-nowrap">Recojo en local</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('delivery')}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition active:scale-98 ${
                          deliveryMethod === 'delivery'
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <Bike className="h-4 w-4 shrink-0" />
                        <span className="whitespace-nowrap">Delivery</span>
                      </button>
                    </div>
                    {deliveryMethod === 'delivery' && (
                      <p className="mt-2 text-xs text-zinc-500">
                        {subtotal >= 60
                          ? 'Envío gratis aplicado por superar S/ 60.00.'
                          : 'Costo de envío S/ 5.00 · Gratis en pedidos desde S/ 60.00.'}
                      </p>
                    )}
                  </div>

                  {/* Customer Info */}
                  <div className="space-y-3 border-t border-zinc-100 pt-5">
                    <p className="text-xs font-semibold tracking-wide text-zinc-700">
                      Datos para confirmar tu pedido
                    </p>

                    <div>
                      <label htmlFor="checkout-name" className="block text-xs font-medium text-zinc-600">
                        Nombre completo *
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ej. Valeria Paredes"
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="checkout-phone" className="block text-xs font-medium text-zinc-600">
                          Celular (9 dígitos) *
                        </label>
                        <input
                          id="checkout-phone"
                          type="tel"
                          required
                          maxLength={9}
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="987654321"
                          className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="checkout-email" className="block text-xs font-medium text-zinc-600">
                          Correo (opcional)
                        </label>
                        <input
                          id="checkout-email"
                          type="email"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          placeholder="tu@correo.com"
                          className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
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
                          <label htmlFor="checkout-address" className="block text-xs font-medium text-zinc-600">
                            Dirección de entrega *
                          </label>
                          <input
                            id="checkout-address"
                            type="text"
                            required
                            value={deliveryAddress}
                            onChange={(e) => setDeliveryAddress(e.target.value)}
                            placeholder="Av. Larco 450, Dpto 302, Miraflores"
                            className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="checkout-ref" className="block text-xs font-medium text-zinc-600">
                            Referencia (opcional)
                          </label>
                          <input
                            id="checkout-ref"
                            type="text"
                            value={deliveryReference}
                            onChange={(e) => setDeliveryReference(e.target.value)}
                            placeholder="Frente al parque, timbre 302"
                            className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                {/* Sticky Summary & Submit */}
                <div className="border-t border-zinc-100 bg-white px-6 py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-zinc-600">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">S/ {subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-600">
                      <span>
                        {deliveryMethod === 'delivery' ? 'Costo de delivery' : 'Recojo en restaurante'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {deliveryFee === 0 ? 'Gratis' : `S/ ${deliveryFee.toFixed(2)}`}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-bold text-zinc-900">
                      <span>Total a pagar</span>
                      <span className="font-mono text-orange-600 tabular-nums">
                        S/ {total.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={isSubmitting}
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-700 disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Confirmando pedido...</span>
                      </>
                    ) : (
                      <span>Confirmar pedido · S/ {total.toFixed(2)}</span>
                    )}
                  </motion.button>
                  <p className="mt-2 text-center text-[11px] text-zinc-400">
                    Modo demo funcional: pago simulado sin cargo bancario real.
                  </p>
                </div>
              </form>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
