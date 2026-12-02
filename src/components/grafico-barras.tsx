"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { marcasEnteras } from "@/lib/estadisticas";

export type SerieBarras = { nombre: string; color: string; valores: number[] };

const ALTO = 210;
const M = { izq: 34, der: 8, arriba: 10, abajo: 24 };
const SEPARACION = 2; // espacio de superficie entre segmentos apilados

/** Rectángulo con las esquinas de arriba redondeadas (el extremo libre de la barra). */
function barraRedondeada(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

/**
 * Barras por mes (una o varias series apiladas). Al pasar el cursor, tocar o
 * usar las flechas del teclado se ve el detalle del mes.
 */
export function GraficoBarras({
  etiquetas,
  nombresLargos,
  series,
  descripcion,
}: {
  /** Etiqueta corta bajo cada barra ("dic"). */
  etiquetas: string[];
  /** Nombre para el detalle ("diciembre de 2026"). */
  nombresLargos: string[];
  series: SerieBarras[];
  /** Resumen para lectores de pantalla. */
  descripcion: string;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(340);
  const [activo, setActivo] = useState<number | null>(null);
  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const medir = () => setAncho(Math.max(260, Math.round(el.clientWidth)));
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const n = etiquetas.length;
  const totales = etiquetas.map((_, i) => series.reduce((s, serie) => s + (serie.valores[i] ?? 0), 0));
  const marcas = marcasEnteras(Math.max(...totales, 0));
  const tope = marcas[marcas.length - 1];
  const anchoUtil = ancho - M.izq - M.der;
  const altoUtil = ALTO - M.arriba - M.abajo;
  const banda = anchoUtil / n;
  const anchoBarra = Math.min(banda * 0.62, 34);
  const y = (v: number) => M.arriba + altoUtil - (v / tope) * altoUtil;
  const xCentro = (i: number) => M.izq + banda * i + banda / 2;
  const letra = ancho >= 560 ? 12 : 11;
  // Con poco espacio se rotula un mes por medio.
  const cada = banda < 30 ? 2 : 1;

  const alMover = (e: PointerEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - caja.left) / caja.width) * ancho;
    const i = Math.floor((px - M.izq) / banda);
    setActivo(i >= 0 && i < n ? i : null);
  };
  const alTeclear = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const actual = activo ?? n - 1;
    setActivo(Math.max(0, Math.min(n - 1, actual + (e.key === "ArrowRight" ? 1 : -1))));
  };

  return (
    <div className="space-y-2">
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700" aria-label="Leyenda">
          {series.map((s) => (
            <li key={s.nombre} className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
              {s.nombre}
            </li>
          ))}
        </ul>
      )}
      <div ref={contenedor} className="relative">
        <svg
          viewBox={`0 0 ${ancho} ${ALTO}`}
          className="h-auto w-full touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-marca-500"
          role="img"
          aria-label={descripcion}
          tabIndex={0}
          onPointerMove={alMover}
          onPointerDown={alMover}
          onPointerLeave={() => setActivo(null)}
          onFocus={() => setActivo(n - 1)}
          onBlur={() => setActivo(null)}
          onKeyDown={alTeclear}
        >
          {marcas.map((m) => (
            <g key={m}>
              <line x1={M.izq} x2={ancho - M.der} y1={y(m)} y2={y(m)} stroke="var(--color-slate-200)" strokeWidth={1} />
              <text x={M.izq - 6} y={y(m)} dy="0.32em" textAnchor="end" fontSize={letra} fill="var(--color-slate-500)">
                {m}
              </text>
            </g>
          ))}
          {activo !== null && (
            <rect
              x={M.izq + banda * activo}
              y={M.arriba}
              width={banda}
              height={altoUtil}
              fill="var(--color-slate-100)"
              opacity={0.7}
            />
          )}
          {etiquetas.map((_, i) => {
            let base = 0;
            const segmentos = series
              .map((s) => ({ color: s.color, valor: s.valores[i] ?? 0 }))
              .filter((s) => s.valor > 0);
            return (
              <g key={i}>
                {segmentos.map((s, j) => {
                  const desde = base;
                  base += s.valor;
                  const yTop = y(base);
                  const alto = y(desde) - yTop - (j > 0 ? SEPARACION : 0);
                  const x = xCentro(i) - anchoBarra / 2;
                  const ultimo = j === segmentos.length - 1;
                  return ultimo ? (
                    <path key={j} d={barraRedondeada(x, yTop, anchoBarra, Math.max(alto, 1), 4)} fill={s.color} />
                  ) : (
                    <rect key={j} x={x} y={yTop} width={anchoBarra} height={Math.max(alto, 1)} fill={s.color} />
                  );
                })}
              </g>
            );
          })}
          <line
            x1={M.izq}
            x2={ancho - M.der}
            y1={y(0)}
            y2={y(0)}
            stroke="var(--color-slate-400)"
            strokeWidth={1}
          />
          {etiquetas.map((e, i) =>
            i % cada === (n - 1) % cada ? (
              <text
                key={i}
                x={xCentro(i)}
                y={ALTO - 6}
                textAnchor="middle"
                fontSize={letra}
                fill={i === activo ? "var(--color-slate-900)" : "var(--color-slate-500)"}
                fontWeight={i === activo ? 600 : 400}
              >
                {e}
              </text>
            ) : null,
          )}
        </svg>
        {activo !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-slate-200 bg-superficie px-3 py-2 text-xs shadow-md"
            style={{
              left: `${(xCentro(activo) / ancho) * 100}%`,
              transform: xCentro(activo) > ancho / 2 ? "translateX(calc(-100% - 10px))" : "translateX(10px)",
            }}
          >
            <p className="mb-1 font-semibold text-slate-900 first-letter:uppercase">{nombresLargos[activo]}</p>
            {series.map((s) => (
              <p key={s.nombre} className="flex items-center justify-between gap-3 text-slate-700">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
                  {s.nombre}
                </span>
                <span className="font-semibold tabular-nums text-slate-900">{s.valores[activo] ?? 0}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
