import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer'
            : 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium text-slate-100 whitespace-nowrap cursor-pointer min-h-[38px]'
        }
      >
        <Smartphone className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
        <span>{compact ? 'Fijar en Inicio' : 'Instalar en Pantalla de Inicio'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl bg-[var(--t-card)] border border-white/15 p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-medium text-[var(--t-accent)]">
                  Acceso directo personal
                </div>
                <h3 id="pwa-guide-title" className="text-base font-bold text-white">
                  Fijar Athletic Pro AI en tu pantalla de inicio
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar instrucciones"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-200 bg-[var(--t-inner)] border border-white/10 rounded-lg p-4">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--t-accent)]">1.</span>
                  <span>
                    Abre este enlace en <strong>Safari</strong> y toca el botón{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      Compartir <Share className="w-3.5 h-3.5 text-[var(--t-secondary)]" />
                    </span>{' '}
                    en la barra inferior.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--t-accent)]">2.</span>
                  <span>
                    Desliza hacia abajo y selecciona <strong>“Añadir a pantalla de inicio”</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--t-accent)]">3.</span>
                  <span>
                    Toca <strong>Añadir</strong>. Tus datos se guardan en tu dispositivo de forma privada.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-slate-200 bg-[var(--t-inner)] border border-white/10 rounded-lg p-4">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--t-accent)]">1.</span>
                  <span>
                    En <strong>Chrome</strong> o <strong>Edge</strong>, abre el menú del navegador (
                    <strong>⋮</strong> arriba a la derecha).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--t-accent)]">2.</span>
                  <span>
                    Selecciona <strong>“Instalar aplicación”</strong> o{' '}
                    <strong>“Añadir a pantalla de inicio”</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--t-accent)]">3.</span>
                  <span>
                    Confirma con{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      Instalar <Download className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                    </span>
                    . Se abrirá como app independiente con tus datos locales.
                  </span>
                </li>
              </ol>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 rounded-lg bg-[var(--t-accent)] text-[var(--t-accent-ink)] text-xs font-semibold hover:bg-[var(--t-accent-hover)] cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
