import React, { useState } from 'react';

export interface LineSeriesPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  tooltipDetail?: string;
}

interface TrendLineChartProps {
  title: string;
  subtitle: string;
  data: LineSeriesPoint[];
  primaryLabel: string;
  primaryUnit: string;
  secondaryLabel?: string;
  secondaryUnit?: string;
  accentColor?: string;
  secondaryColor?: string;
}

export const TrendLineChart: React.FC<TrendLineChartProps> = ({
  title,
  subtitle,
  data,
  primaryLabel,
  primaryUnit,
  secondaryLabel,
  secondaryUnit,
  accentColor = '#38BDF8',
  secondaryColor = '#818CF8',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
        <h3 className="text-base font-semibold text-slate-100">{title}</h3>
        <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
        <div className="h-44 flex items-center justify-center text-sm text-slate-500">
          Registra al menos 2 mediciones o sesiones para visualizar la tendencia.
        </div>
      </div>
    );
  }

  const width = 560;
  const height = 200;
  const padL = 42;
  const padR = secondaryLabel ? 42 : 18;
  const padT = 18;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const pVals = data.map((d) => d.value);
  const pMinRaw = Math.min(...pVals);
  const pMaxRaw = Math.max(...pVals);
  const pSpan = Math.max(1, pMaxRaw - pMinRaw);
  const pMin = pMinRaw >= 0 ? Math.max(0, pMinRaw - pSpan * 0.2) : pMinRaw - pSpan * 0.2;
  const pMax = pMaxRaw + pSpan * 0.2;

  const hasSecondary = Boolean(secondaryLabel && data.some((d) => typeof d.secondaryValue === 'number'));
  const sVals = hasSecondary ? data.map((d) => d.secondaryValue ?? 0) : [0];
  const sMinRaw = Math.min(...sVals);
  const sMaxRaw = Math.max(...sVals);
  const sSpan = Math.max(1, sMaxRaw - sMinRaw);
  const sMin = sMinRaw >= 0 ? Math.max(0, sMinRaw - sSpan * 0.2) : sMinRaw - sSpan * 0.2;
  const sMax = sMaxRaw + sSpan * 0.2;

  const getX = (idx: number) =>
    data.length === 1 ? padL + innerW / 2 : padL + (idx / (data.length - 1)) * innerW;

  const getPY = (val: number) => padT + innerH - ((val - pMin) / (pMax - pMin)) * innerH;
  const getSY = (val: number) => padT + innerH - ((val - sMin) / (sMax - sMin)) * innerH;

  const primaryPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getPY(d.value).toFixed(1)}`)
    .join(' ');

  const secondaryPath = hasSecondary
    ? data
        .map(
          (d, i) =>
            `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getSY(d.secondaryValue ?? sMinRaw).toFixed(1)}`
        )
        .join(' ')
    : '';

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1];

  return (
    <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <div className="text-right font-mono tabular-nums text-xs">
          <div className="text-slate-200 font-medium">
            {activePoint.label} ·{' '}
            <span style={{ color: accentColor }}>
              {activePoint.value} {primaryUnit}
            </span>
            {hasSecondary && activePoint.secondaryValue !== undefined && (
              <>
                {' · '}
                <span style={{ color: secondaryColor }}>
                  {activePoint.secondaryValue} {secondaryUnit}
                </span>
              </>
            )}
          </div>
          <div className="text-slate-500 mt-0.5">
            {primaryLabel}
            {secondaryLabel ? ` / ${secondaryLabel}` : ''}
          </div>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 select-none"
          role="img"
          aria-label={title}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + innerH * t;
            const valLabel = (pMax - (pMax - pMin) * t).toFixed(1);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valLabel}
                </text>
              </g>
            );
          })}

          {hasSecondary &&
            [0, 0.5, 1].map((t) => {
              const y = padT + innerH * t;
              const valLabel = (sMax - (sMax - sMin) * t).toFixed(1);
              return (
                <text
                  key={`sec-${t}`}
                  x={width - padR + 6}
                  y={y + 4}
                  textAnchor="start"
                  fill={secondaryColor}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {valLabel}
                </text>
              );
            })}

          {secondaryPath && (
            <path
              d={secondaryPath}
              fill="none"
              stroke={secondaryColor}
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeLinecap="round"
            />
          )}

          <path
            d={primaryPath}
            fill="none"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {data.map((d, idx) => {
            const cx = getX(idx);
            const cy = getPY(d.value);
            const isActive = hoveredIdx === idx;
            return (
              <g key={`${d.label}-${idx}`}>
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  fill={isActive ? '#F1F5F9' : '#64748B'}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {d.label}
                </text>
                {hasSecondary && d.secondaryValue !== undefined && (
                  <circle
                    cx={cx}
                    cy={getSY(d.secondaryValue)}
                    r={isActive ? 4.5 : 3}
                    fill={secondaryColor}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 5 : 3.5}
                  fill="var(--t-inner)"
                  stroke={accentColor}
                  strokeWidth="2"
                />
                <rect
                  x={cx - 18}
                  y={padT}
                  width={36}
                  height={innerH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export interface MuscleVolumeBar {
  muscle: string;
  sets: number;
}

export const VolumeBarChart: React.FC<{
  data: MuscleVolumeBar[];
  accentColor?: string;
  secondaryColor?: string;
}> = ({ data, accentColor = '#38BDF8', secondaryColor = '#818CF8' }) => {
  const maxSets = Math.max(20, ...data.map((d) => d.sets));

  return (
    <div className="bg-[var(--t-card)] border border-white/10 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Volumen Semanal por Grupo Muscular</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Rango óptimo de hipertrofia habitual: 10–18 series efectivas/semana
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400">Series directas</span>
      </div>

      <div className="space-y-3">
        {data.map((item) => {
          const pct = Math.min(100, Math.round((item.sets / maxSets) * 100));
          const zoneLabel =
            item.sets > 18 ? 'Alto (vigilar fatiga)' : item.sets >= 10 ? 'Óptimo' : 'Mantenimiento';
          const barColor =
            item.sets > 18 ? '#F59E0B' : item.sets >= 10 ? accentColor : secondaryColor;

          return (
            <div key={item.muscle} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">{item.muscle}</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {item.sets} series · {zoneLabel}
                </span>
              </div>
              <div className="h-2.5 w-full bg-[var(--t-inner)] rounded-sm overflow-hidden border border-white/5">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
