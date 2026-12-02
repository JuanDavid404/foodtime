import { motion } from 'motion/react';
import {
  ArrowRight,
  ChefHat,
  Clock,
  Heart,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import type { DemoUser, MenuItem, Order } from '../types/foodtime';
import { MENU_ITEMS } from '../data/menuData';
import { PWAInstallButton } from './PWAInstallButton';
import { DishVisual } from './DishVisual';

interface ProfileViewProps {
  user: DemoUser | null;
  orders: Order[];
  favoriteDishIds: string[];
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenAdmin: () => void;
  onSelectOrder: (code: string) => void;
  onSelectDish: (item: MenuItem) => void;
}

export function ProfileView({
  user,
  orders,
  favoriteDishIds,
  onOpenAuth,
  onLogout,
  onOpenAdmin,
  onSelectOrder,
  onSelectDish,
}: ProfileViewProps) {
  const favoriteDishes = MENU_ITEMS.filter((item) => favoriteDishIds.includes(item.id));

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8"
    >
      {/* Profile Identity Card */}
      <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              {user?.role === 'admin' ? (
                <ShieldCheck className="h-8 w-8" />
              ) : (
                <UserIcon className="h-8 w-8" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-orange-600">
                {user
                  ? user.role === 'admin'
                    ? 'Personal del restaurante'
                    : 'Cliente FOODTIME'
                  : 'Sesión de invitado (Demo local)'}
              </p>
              <h1 className="font-display text-2xl font-extrabold text-zinc-900">
                {user ? user.name : '¡Bienvenido a FOODTIME!'}
              </h1>
              <p className="mt-0.5 text-xs text-zinc-500">
                {user
                  ? `${user.phone} · ${user.email}`
                  : 'Inicia sesión para guardar tus datos de entrega y agilizar tus pedidos.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-4 text-xs font-bold text-zinc-700 transition hover:bg-zinc-100"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar sesión</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF5A1F] to-[#EA480F] px-5 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700"
              >
                <UserIcon className="h-4 w-4" />
                <span>Iniciar sesión</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* PWA Install Prompt Card */}
      <PWAInstallButton variant="card" />

      {/* Restaurant Admin Access Card */}
      <button
        type="button"
        onClick={onOpenAdmin}
        className="flex w-full items-center justify-between rounded-3xl border border-zinc-200/80 bg-zinc-900 p-6 text-left text-white transition hover:bg-zinc-800 active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-white">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-orange-300">
              Operaciones de cocina
            </p>
            <h2 className="font-display text-lg font-bold">
              Abrir Panel Administrativo del Restaurante
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Gestiona pedidos entrantes, tiempos de preparación y entregas en vivo.
            </p>
          </div>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-orange-400" />
      </button>

      {/* Favorite Dishes */}
      <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-zinc-900">
            <Heart className="h-5 w-5 text-rose-500" />
            <span>Tus platos favoritos</span>
          </h2>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {favoriteDishes.length}
          </span>
        </div>

        {favoriteDishes.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">
            Toca el ícono de corazón en cualquier plato para guardarlo aquí.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {favoriteDishes.map((dish) => (
              <button
                key={dish.id}
                type="button"
                onClick={() => onSelectDish(dish)}
                className="flex items-center gap-3 rounded-2xl border border-zinc-100 bg-[#FAF8F5] p-3 text-left transition hover:border-orange-200 hover:bg-orange-50/40"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                  <DishVisual image={dish.image} artworkKey={dish.artworkKey} name={dish.name} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-zinc-900">{dish.name}</p>
                  <p className="font-mono text-xs font-semibold text-orange-600 tabular-nums">
                    S/ {dish.price.toFixed(2)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-zinc-900">
            <Clock className="h-5 w-5 text-orange-500" />
            <span>Pedidos recientes</span>
          </h2>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {orders.length}
          </span>
        </div>

        {orders.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">
            Aún no has realizado pedidos en esta sesión.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {orders.slice(0, 5).map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => onSelectOrder(order.code)}
                className="flex w-full items-center justify-between rounded-2xl border border-zinc-100 bg-[#FAF8F5] px-4 py-3 text-left transition hover:border-orange-200"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-zinc-900">{order.code}</p>
                  <p className="text-xs text-zinc-500">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-orange-600 tabular-nums">
                    S/ {order.total.toFixed(2)}
                  </p>
                  <p className="text-[11px] font-medium text-zinc-500">Ver estado</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  );
}
