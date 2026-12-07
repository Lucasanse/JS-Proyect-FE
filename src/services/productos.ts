import i18n from "../locales";
import { url, urlCategorias, urlMarcas } from "./api";

// Tipos que devuelve GET /api/productos (ver catalogo.types.ts en el BE).

// Oferta vigente: precio y precioFinal del producto ya tienen el descuento; acá van los normales
export interface OfertaVigente {
  precioOriginal: number; // sin IVA
  precioFinalOriginal: number; // con IVA
  porcentaje: number; // para el badge "% OFF"
  fin: string | null; // ISO; null = sin fecha de fin
}

export interface ProductoResumen {
  id: number;
  nombre: string;
  descripcion: string;
  precioFinal: number; // con IVA (precio es sin IVA). Con oferta, ya tiene el descuento
  alicuotaIva: number; // 21 o 10.5
  oferta: OfertaVigente | null;
  marca: string;
  precio: number;
  stock: number;
  imagenUrl: string | null;
  nuevoIngreso: boolean; // lo marca el admin (logo de "nuevo ingreso")
  disponible: boolean;
  categoria: { id: number; nombre: string };
  esComponentePC: boolean;
  tipoComponente: string | null;
}

export interface Paginado<T> {
  data: T[];
  paginacion: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export const PRODUCTOS_POR_PAGINA = 15;

// Filtros del catálogo. Usan los mismos nombres que los query params del BE y de la URL del FE:
// /productos?q=ryzen&categoria=2&marca=AMD&precioMin=1000&precioMax=500000
export interface FiltrosProductos {
  q?: string;
  categoria?: string; // id de la categoría
  marca?: string;
  precioMin?: string;
  precioMax?: string;
  conStock?: string; // "true" = solo productos con stock
  oferta?: string; // "true" = solo productos con una oferta vigente
  nuevo?: string; // "true" = solo los marcados como nuevo ingreso
  orden?: "nuevos"; // los últimos que se cargaron primero
}

export interface Categoria {
  id: number;
  nombre: string;
}

export async function obtenerPaginaProductos(
  page: number,
  signal?: AbortSignal,
  filtros: FiltrosProductos = {},
): Promise<Paginado<ProductoResumen>> {
  const params = new URLSearchParams({
    ...filtros,
    page: String(page),
    limit: String(PRODUCTOS_POR_PAGINA),
  });
  params.set("lang", i18n.resolvedLanguage || "es");

  const res = await fetch(`${url}?${params}`, { signal });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar los productos`);
  return res.json();
}

// Productos que eligió el admin para el inicio (solo activos y con stock)
export async function obtenerDestacados(signal?: AbortSignal): Promise<ProductoResumen[]> {
  const lang = i18n.resolvedLanguage || "es";
  const res = await fetch(`${url}/destacados?lang=${lang}`, { signal });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar los destacados`);
  return res.json();
}

export async function obtenerCategorias(
  signal?: AbortSignal,
): Promise<Categoria[]> {
  const lang = i18n.resolvedLanguage || "es";
  const res = await fetch(`${urlCategorias}?lang=${lang}`, { signal });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar las categorías`);
  return res.json();
}

// Con categoría, solo trae las marcas que tienen productos en esa categoría
export async function obtenerMarcas(
  categoria?: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const query = categoria ? `?${new URLSearchParams({ categoria })}` : "";
  const res = await fetch(`${urlMarcas}${query}`, { signal });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar las marcas`);
  return res.json();
}
