import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface GlossaryHintProps {
  variant?: 'training' | 'cardio' | 'all';
  label?: string;
}

export const GlossaryHint: React.FC<GlossaryHintProps> = ({
  variant = 'all',
  label = '¿Dudas con términos como RIR, RPE o Tempo? Ver guía rápida',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-[var(--t-card)] border border-white/10 rounded-xl">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
          <span>{label}</span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {(variant === 'training' || variant === 'all') && (
            <>
              <div className="bg-[var(--t-inner)] rounded-lg p-3 space-y-1">
                <div className="font-semibold text-[var(--t-accent)]">RIR (Repeticiones en Reserva)</div>
                <p className="text-slate-400 leading-relaxed">
                  Cuántas repeticiones más podrías haber hecho antes del fallo. Ejemplo: RIR 2 significa que paras sintiendo que te quedaban 2 limpias.
                </p>
              </div>
              <div className="bg-[var(--t-inner)] rounded-lg p-3 space-y-1">
                <div className="font-semibold text-[var(--t-accent)]">RPE (Esfuerzo Percibido 1–10)</div>
                <p className="text-slate-400 leading-relaxed">
                  Qué tan exigente fue la serie o sesión. RPE 8 = esfuerzo exigente pero controlado; RPE 10 = esfuerzo máximo sin margen.
                </p>
              </div>
              <div className="bg-[var(--t-inner)] rounded-lg p-3 space-y-1">
                <div className="font-semibold text-[var(--t-accent)]">Tempo (ej. 3-1-1-0)</div>
                <p className="text-slate-400 leading-relaxed">
                  Velocidad de cada fase en segundos: bajada (3s), pausa abajo (1s), subida explosiva (1s) y pausa arriba (0s).
                </p>
              </div>
            </>
          )}

          {(variant === 'cardio' || variant === 'all') && (
            <div className="bg-[var(--t-inner)] rounded-lg p-3 space-y-1">
              <div className="font-semibold text-[var(--t-secondary)]">LISS · MISS · HIIT</div>
              <p className="text-slate-400 leading-relaxed">
                LISS: ritmo suave donde puedes hablar. MISS: ritmo moderado constante. HIIT: intervalos cortos intensos con descansos activos.
              </p>
            </div>
          )}

          {variant === 'all' && (
            <>
              <div className="bg-[var(--t-inner)] rounded-lg p-3 space-y-1">
                <div className="font-semibold text-white">1RM Estimado</div>
                <p className="text-slate-400 leading-relaxed">
                  Cálculo automático de tu fuerza máxima a 1 repetición según el peso y repeticiones que lograste hoy, sin arriesgarte a probar máximos reales.
                </p>
              </div>
              <div className="bg-[var(--t-inner)] rounded-lg p-3 space-y-1">
                <div className="font-semibold text-white">Sobrecarga Progresiva</div>
                <p className="text-slate-400 leading-relaxed">
                  La app solo te sugiere subir peso cuando completas tus series con buena técnica, RIR adecuado y buen sueño/recuperación.
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
