"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatearValor, marcasEje } from "@/lib/examenes";

export type Punto = { fecha: string; valor: number };

const ANCHO_INICIAL = 340;
const ALTO_BASE = 190;
const M = { izq: 44, der: 16, arriba: 18, abajo: 26 };

const tiempo = (fecha: string) => Date.parse(`${fecha}T12:00:00Z`);
const fechaCorta = (fecha: string) =>
  new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" }).format(
    new Date(`${fecha}T12:00:00Z`),
  );

/**
 * Evolución de un examen en el tiempo (una serie): línea de 2 px, puntos con
 * anillo de superficie, eje Y con marcas redondas y un indicador que, al tocar
 * o pasar el cursor (o con las flechas del teclado), muestra fecha y valor.
 */
export function GraficoEvolucion({ puntos, unidad, examen }: { puntos: Punto[]; unidad: string | null; examen: string }) {
  const datos = [...puntos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const [activo, setActivo] = useState<number | null>(null);
  // El dibujo usa el ancho real del contenedor: así el texto y la línea no se
  // agrandan en pantallas anchas (computador) y el gráfico gana espacio útil.
  const contenedor = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(ANCHO_INICIAL);
  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const medir = () => setAncho(Math.max(260, Math.round(el.clientWidth)));
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const alto = ancho >= 560 ? 250 : ALTO_BASE;
  const letra = ancho >= 560 ? 12 : 10;
  if (!datos.length) return null;

  const valores = datos.map((p) => p.valor);
  const marcas = marcasEje(Math.min(...valores), Math.max(...valores));
  const yMin = marcas[0];
  const yMax = marcas[marcas.length - 1];
  const t0 = tiempo(datos[0].fecha);
  const t1 = tiempo(datos[datos.length - 1].fecha);
  const anchoUtil = ancho - M.izq - M.der;
  const altoUtil = alto - M.arriba - M.abajo;
  const x = (fecha: string) => (t1 === t0 ? M.izq + anchoUtil / 2 : M.izq + ((tiempo(fecha) - t0) / (t1 - t0)) * anchoUtil);
  const y = (valor: number) => M.arriba + (1 - (valor - yMin) / (yMax - yMin)) * altoUtil;
  const coords = datos.map((p) => ({ ...p, cx: x(p.fecha), cy: y(p.valor) }));
  const linea = coords.map((c, i) => `${i ? "L" : "M"}${c.cx.toFixed(1)},${c.cy.toFixed(1)}`).join(" ");
  const area = `${linea} L${coords[coords.length - 1].cx.toFixed(1)},${M.arriba + altoUtil} L${coords[0].cx.toFixed(1)},${M.arriba + altoUtil} Z`;
  const ultimo = coords[coords.length - 1];
  const sel = activo === null ? null : coords[activo];

  const alMover = (e: PointerEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - caja.left) / caja.width) * ancho;
    let mejor = 0;
    coords.forEach((c, i) => {
      if (Math.abs(c.cx - px) < Math.abs(coords[mejor].cx - px)) mejor = i;
    });
    setActivo(mejor);
  };
  const alTeclear = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const actual = activo ?? coords.length - 1;
    setActivo(Math.max(0, Math.min(coords.length - 1, actual + (e.key === "ArrowRight" ? 1 : -1))));
  };
  const textoUnidad = unidad ? ` ${unidad}` : "";

  return (
    <div ref={contenedor} className="relative">
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        className="h-auto w-full touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-marca-500"
        role="img"
        aria-label={`Evolución de ${examen}: ${datos.length} resultados, el último ${formatearValor(ultimo.valor)}${textoUnidad} el ${fechaCorta(ultimo.fecha)}`}
        tabIndex={0}
        onPointerMove={alMover}
        onPointerDown={alMover}
        onPointerLeave={() => setActivo(null)}
        onFocus={() => setActivo(coords.length - 1)}
        onBlur={() => setActivo(null)}
        onKeyDown={alTeclear}
      >
        {marcas.map((m) => (
          <g key={m}>
            <line x1={M.izq} x2={ancho - M.der} y1={y(m)} y2={y(m)} stroke="var(--color-slate-200)" strokeWidth={1} />
            <text x={M.izq - 6} y={y(m)} dy="0.32em" textAnchor="end" fontSize={letra} fill="var(--color-slate-500)">
              {formatearValor(m)}
            </text>
          </g>
        ))}
        <text x={M.izq} y={alto - 6} fontSize={letra} fill="var(--color-slate-500)">
          {fechaCorta(datos[0].fecha)}
        </text>
        {datos.length > 1 && (
          <text x={ancho - M.der} y={alto - 6} textAnchor="end" fontSize={letra} fill="var(--color-slate-500)">
            {fechaCorta(ultimo.fecha)}
          </text>
        )}
        {coords.length > 1 && <path d={area} fill="var(--color-grafico)" opacity={0.1} />}
        {coords.length > 1 && (
          <path d={linea} fill="none" stroke="var(--color-grafico)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        )}
        {sel && (
          <line x1={sel.cx} x2={sel.cx} y1={M.arriba} y2={M.arriba + altoUtil} stroke="var(--color-slate-400)" strokeWidth={1} />
        )}
        {coords.map((c, i) => (
          <circle
            key={c.fecha + i}
            cx={c.cx}
            cy={c.cy}
            r={activo === i ? 6 : 4}
            fill="var(--color-grafico)"
            stroke="var(--color-superficie)"
            strokeWidth={2}
          />
        ))}
        {!sel && (
          <text
            x={Math.min(ultimo.cx, ancho - M.der)}
            y={Math.max(ultimo.cy - 10, 10)}
            textAnchor={ultimo.cx > ancho - 60 ? "end" : "middle"}
            fontSize={letra + 1}
            fontWeight={600}
            fill="var(--color-slate-900)"
          >
            {formatearValor(ultimo.valor)}
          </text>
        )}
      </svg>
      {sel && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 rounded-lg border border-slate-200 bg-superficie px-2.5 py-1.5 text-xs shadow-md"
          style={{
            left: `${(sel.cx / ancho) * 100}%`,
            transform: sel.cx > ancho / 2 ? "translateX(calc(-100% - 8px))" : "translateX(8px)",
          }}
        >
          <span className="block text-sm font-bold text-slate-900">
            {formatearValor(sel.valor)}
            {textoUnidad}
          </span>
          <span className="block text-slate-500">{fechaCorta(sel.fecha)}</span>
        </div>
      )}
    </div>
  );
}

/** Minigráfico para las tarjetas (decorativo: el valor va escrito al lado). */
export function MiniGrafico({ puntos }: { puntos: Punto[] }) {
  const datos = [...puntos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (datos.length < 2) return null;
  const w = 88;
  const h = 28;
  const valores = datos.map((p) => p.valor);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const t0 = tiempo(datos[0].fecha);
  const t1 = tiempo(datos[datos.length - 1].fecha);
  const px = (p: Punto) => 4 + ((tiempo(p.fecha) - t0) / (t1 - t0 || 1)) * (w - 8);
  const py = (p: Punto) => (max === min ? h / 2 : 4 + (1 - (p.valor - min) / (max - min)) * (h - 8));
  const ultimo = datos[datos.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" className="shrink-0">
      <polyline
        points={datos.map((p) => `${px(p).toFixed(1)},${py(p).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="var(--color-grafico)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={px(ultimo)} cy={py(ultimo)} r={3.5} fill="var(--color-grafico)" stroke="var(--color-superficie)" strokeWidth={2} />
    </svg>
  );
}
