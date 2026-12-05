// Es la misma instancia que inicializa src/i18n.js
import i18n from "i18next";
import { urlArmador } from "./api";
import type { CarritoDetalle } from "./carrito";
import type { ProductoResumen } from "./productos";

// Tipos que devuelve /api/armador (ver armador.types.ts y armador.compatibilidad.ts en el BE).

// Pasos del asistente, en orden. Son los tipos de componente del BE.
export const TIPOS_ARMADOR = ["Motherboard", "CPU", "RAM", "Gabinete", "GPU", "Almacenamiento", "Fuente"] as const;
export type TipoArmador = (typeof TIPOS_ARMADOR)[number];

// Pasos opcionales del final: el monitor y los demás periféricos (mouse, teclado...).
// Se puede elegir más de uno y no tienen reglas de compatibilidad ni consumo.
export const PASO_MONITOR = "Monitor";
export const CATEGORIA_MONITORES = "Monitores";
export const PASO_PERIFERICOS = "Perifericos";
export const PASOS_EXTRA = [PASO_MONITOR, PASO_PERIFERICOS] as const;
export type PasoExtra = (typeof PASOS_EXTRA)[number];
export const esPasoExtra = (paso: string): paso is PasoExtra => (PASOS_EXTRA as readonly string[]).includes(paso);

export type PasoArmador = TipoArmador | PasoExtra;
export const PASOS_ARMADOR: readonly PasoArmador[] = [...TIPOS_ARMADOR, ...PASOS_EXTRA];

// En estos pasos se puede elegir más de una unidad (ej. 2 módulos de memoria)
export const TIPOS_CON_CANTIDAD: readonly PasoArmador[] = ["RAM", "Almacenamiento", ...PASOS_EXTRA];
export const CANTIDAD_MAXIMA = 4;

// En estos pasos se pueden elegir varios productos distintos (ej. un NVMe y un disco rígido),
// mientras entren en las conexiones del motherboard
export const TIPOS_MULTIPLES: readonly PasoArmador[] = ["Almacenamiento"];
export const permiteVarios = (paso: PasoArmador) => TIPOS_MULTIPLES.includes(paso);

// Pasos donde se puede poner más de una unidad o producto: al elegir no se avanza solo al siguiente
export const permiteMasDeUno = (paso: PasoArmador) =>
  TIPOS_CON_CANTIDAD.includes(paso) || permiteVarios(paso);

export interface ProductoArmador extends ProductoResumen {
  paso: PasoArmador; // tipo de componente, "Monitor" o "Perifericos"
  watts: number;
  especificaciones: { nombre: string; valor: string; unidad: string | null }[];
}

export interface Incompatibilidad {
  codigo: string; // SOCKET_CPU_MOTHER, LARGO_GPU_GABINETE... (se traduce con armarPc.incompatibilidad.*)
  motivo: string; // en español, se usa si no hay traducción
  productos: number[];
  datos: Record<string, string | number>;
}

export interface Faltante {
  tipo: TipoArmador;
  codigo: "OBLIGATORIO" | "SIN_GRAFICOS_INTEGRADOS";
}

export interface PotenciaCalculada {
  consumo: number;
  margenPorcentaje: number;
  recomendada: number;
}

export interface CompatiblesRespuesta {
  tipo: PasoArmador;
  productos: ProductoArmador[];
  incompatibles: { producto: ProductoArmador; motivos: Incompatibilidad[] }[];
}

export interface ValidacionArmado {
  valida: boolean;
  completa: boolean;
  incompatibilidades: Incompatibilidad[];
  faltantes: Faltante[];
  potencia: PotenciaCalculada;
  total: number;
}

export interface FuenteSugeridaRespuesta {
  potencia: PotenciaCalculada;
  fuentes: ProductoArmador[]; // de la más barata a la más cara
}

export interface ComponenteElegido {
  producto: ProductoArmador;
  cantidad: number;
}

// Servicio que se suma al armado (armado de PC, instalación de Windows...). No es un producto:
// viene de la tabla de servicios del BE, con su precio, y va al carrito una sola vez.
export interface ServicioArmado {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  precio: number; // sin IVA
  precioFinal: number; // con IVA
  alicuotaIva: number;
}

// Lo que se compra con el armado: un componente o un periférico (los servicios van aparte)
export interface ItemArmado {
  producto: ProductoResumen;
  cantidad: number;
}

export interface PresetArmado {
  id: number;
  nombre: string;
  potenciaWatts: number;
  componentes: ComponenteElegido[];
}

// Error del BE. En un 409 (armado incompatible o incompleto) trae el detalle.
export class ArmadorError extends Error {
  status: number;
  incompatibilidades: Incompatibilidad[];

  constructor(status: number, message: string, incompatibilidades: Incompatibilidad[] = []) {
    super(message);
    this.status = status;
    this.incompatibilidades = incompatibilidades;
  }
}

// Lo que se manda al BE: solo ids y cantidades
const aSeleccion = (componentes: ItemArmado[]) =>
  componentes.map((c) => ({ idProducto: c.producto.id, cantidad: c.cantidad }));

// credentials: "include" manda la cookie de sesión de Better Auth al BE.
async function pedir<T>(path: string, init: RequestInit = {}): Promise<T> {
  const params = new URLSearchParams({ lang: i18n.resolvedLanguage || "es" });
  const res = await fetch(`${urlArmador}${path}?${params}`, {
    ...init,
    credentials: "include",
    headers: init.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (res.status === 204) return undefined as T;
  // Si se cancela mientras llega el cuerpo, el error se propaga: no hay que devolver {} como si fueran datos
  const data = await res.json().catch((e) => {
    if (init.signal?.aborted) throw e;
    return {};
  });
  if (!res.ok) throw new ArmadorError(res.status, data.error || `Error ${res.status}`, data.incompatibilidades);
  return data;
}

const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  pedir<T>(path, { method: "POST", body: JSON.stringify(body), signal });

export const obtenerCompatibles = (tipo: PasoArmador, componentes: ComponenteElegido[], signal?: AbortSignal) =>
  post<CompatiblesRespuesta>("/compatibles", { tipo, seleccion: aSeleccion(componentes) }, signal);

export const validarArmado = (componentes: ComponenteElegido[], signal?: AbortSignal) =>
  post<ValidacionArmado>("/validar", { seleccion: aSeleccion(componentes) }, signal);

export const obtenerFuenteSugerida = (componentes: ComponenteElegido[], signal?: AbortSignal) =>
  post<FuenteSugeridaRespuesta>("/fuente-sugerida", { seleccion: aSeleccion(componentes) }, signal);

export const obtenerServicios = (signal?: AbortSignal) => pedir<ServicioArmado[]>("/servicios", { signal });

export const agregarArmadoAlCarrito = (componentes: ItemArmado[], servicios: ServicioArmado[]) =>
  post<CarritoDetalle>("/carrito", { seleccion: aSeleccion(componentes), servicios: servicios.map((s) => s.id) });

export const listarPresets = (signal?: AbortSignal) => pedir<PresetArmado[]>("/presets", { signal });

export const guardarPreset = (nombre: string, componentes: ComponenteElegido[]) =>
  post<PresetArmado>("/presets", { nombre, seleccion: aSeleccion(componentes) });

export const eliminarPreset = (id: number) => pedir<void>(`/presets/${id}`, { method: "DELETE" });

// ─── Armados recomendados (guía /armar-pc/guia) ─────────────────────────
// Ver armadosRecomendados.controller.ts en el BE.

// Íconos que puede tener un armado (mismos códigos que ICONOS_ARMADO del BE)
export const ICONOS_ARMADO = ["maletin", "libro", "joystick", "rayo", "cohete", "paleta", "televisor"] as const;
export type IconoArmado = (typeof ICONOS_ARMADO)[number];

// OK: se puede comprar. Si no, hay que reemplazarlo antes de comprar el armado.
export type EstadoComponenteRecomendado = "OK" | "SIN_STOCK" | "STOCK_INSUFICIENTE" | "INACTIVO";

export interface ComponenteRecomendado {
  producto: ProductoArmador;
  cantidad: number;
  estado: EstadoComponenteRecomendado;
  // Producto compatible y con stock que lo puede reemplazar (solo si estado no es OK)
  reemplazo: ProductoArmador | null;
}

export interface ArmadoRecomendado {
  id: number;
  nombre: string; // ya en el idioma pedido
  descripcion: string;
  icono: string;
  orden: number;
  activo: boolean;
  componentes: ComponenteRecomendado[]; // en el orden de los pasos
  total: number; // con los precios y ofertas de hoy, sin IVA
  totalFinal: number; // con IVA
  totalSinOferta: number; // sin las ofertas (iguales a total/totalFinal si no hay ninguna)
  totalFinalSinOferta: number;
  potencia: PotenciaCalculada;
  valida: boolean;
  completa: boolean;
  disponible: boolean; // se puede comprar tal cual
}

export const obtenerRecomendados = (signal?: AbortSignal) => pedir<ArmadoRecomendado[]>("/recomendados", { signal });
