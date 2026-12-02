import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck, User, X } from 'lucide-react';
import type { DemoUser } from '../types/foodtime';

interface AuthModalProps {
  isOpen: boolean;
  currentUser: DemoUser | null;
  onClose: () => void;
  onLogin: (user: DemoUser) => void;
  onLogout: () => void;
}

export function AuthModal({
  isOpen,
  currentUser,
  onClose,
  onLogin,
  onLogout,
}: AuthModalProps) {
  const [role, setRole] = useState<'customer' | 'admin'>('customer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [adminPin, setAdminPin] = useState('2026');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (role === 'admin') {
      if (adminPin.trim() !== '2026') {
        setError('Código de acceso incorrecto. Usa el PIN de demostración: 2026.');
        return;
      }
      onLogin({
        id: 'admin_demo',
        name: name.trim() || 'Encargado de Cocina',
        phone: '999000111',
        email: email.trim() || 'cocina@foodtime.pe',
        role: 'admin',
        isDemoAuth: true,
      });
      onClose();
      return;
    }

    if (name.trim().length < 2) {
      setError('Ingresa tu nombre para continuar.');
      return;
    }
    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^\d{9}$/.test(cleanPhone)) {
      setError('Ingresa un celular válido de 9 dígitos.');
      return;
    }

    onLogin({
      id: `cust_${Date.now()}`,
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim() || 'cliente@foodtime.pe',
      role: 'customer',
      defaultAddress: address.trim() || undefined,
      isDemoAuth: true,
    });
    onClose();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Inicio de sesión"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-900">
                  {currentUser ? 'Tu cuenta FOODTIME' : 'Iniciar sesión'}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Sesión local de demostración (sin Firebase Auth configurado)
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar ventana"
                className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {currentUser ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-xs font-medium text-zinc-500">
                    {currentUser.role === 'admin' ? 'Personal del restaurante' : 'Cliente'}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-zinc-900">
                    {currentUser.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    {currentUser.email} · {currentUser.phone}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
                >
                  Cerrar sesión
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRole('customer');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      role === 'customer'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Cliente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRole('admin');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      role === 'admin'
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Restaurante</span>
                  </button>
                </div>

                {role === 'customer' ? (
                  <>
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-700">
                        Nombre completo
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ej. Carlos Mendoza"
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="auth-phone" className="block text-xs font-medium text-zinc-700">
                          Celular
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          required
                          maxLength={9}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="987654321"
                          className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 font-mono text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-700">
                          Correo
                        </label>
                        <input
                          id="auth-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="carlos@correo.pe"
                          className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="auth-address" className="block text-xs font-medium text-zinc-700">
                        Dirección habitual (opcional)
                      </label>
                      <input
                        id="auth-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Av. Javier Prado 1240, San Isidro"
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs text-orange-900">
                      Acceso para personal de cocina y administración. PIN de prueba:{' '}
                      <span className="font-mono font-bold">2026</span>
                    </div>
                    <div>
                      <label htmlFor="auth-admin-name" className="block text-xs font-medium text-zinc-700">
                        Nombre del operador
                      </label>
                      <input
                        id="auth-admin-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jefe de Cocina"
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="auth-admin-pin" className="block text-xs font-medium text-zinc-700">
                        PIN de restaurante
                      </label>
                      <input
                        id="auth-admin-pin"
                        type="password"
                        required
                        value={adminPin}
                        onChange={(e) => setAdminPin(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 font-mono text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {error && <p className="text-xs font-medium text-red-600">{error}</p>}

                <button
                  type="submit"
                  className="h-12 w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-sm font-semibold text-white shadow-md shadow-orange-500/20 transition hover:from-orange-600 hover:to-orange-700 active:scale-98"
                >
                  {role === 'admin' ? 'Ingresar como Restaurante' : 'Guardar perfil y continuar'}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
