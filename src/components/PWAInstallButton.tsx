import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={install}
          className="flex w-full items-center justify-between rounded-2xl border border-orange-200 bg-orange-50/70 p-4 text-left transition hover:bg-orange-100/70 active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-900">Instalar app FOODTIME</p>
              <p className="text-xs text-zinc-600">Acceso rápido desde tu pantalla de inicio</p>
            </div>
          </div>
          <span className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white">
            Instalar
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'card'
              ? 'flex w-full items-center justify-between rounded-2xl border border-orange-200 bg-orange-50/70 p-4 text-left transition hover:bg-orange-100/70'
              : 'inline-flex h-10 items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 whitespace-nowrap shrink-0'
          }
        >
          <span className="inline-flex items-center gap-1.5">
            <Share className="h-3.5 w-3.5" />
            <span>Instalar en iPhone / iPad</span>
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-zinc-900">
                  Instalar FOODTIME en iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-zinc-600">
                <li>
                  1. Toca el botón <strong>Compartir</strong> en la barra inferior de Safari.
                </li>
                <li>
                  2. Desliza y selecciona <strong>Agregar a inicio</strong>.
                </li>
                <li>
                  3. Pulsa <strong>Agregar</strong> para usar FOODTIME como app nativa.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 h-11 w-full rounded-xl bg-zinc-900 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
