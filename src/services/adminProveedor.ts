import { urlAdminProveedor } from "./api";
import { pedir, type ProductoInput } from "./adminProductos";
import type { SugerenciaProducto } from "./analisisIA";
import type { Paginado } from "./productos";

// Catálogo del mayorista Elit (ver ProductoProveedorAdmin en catalogo.types.ts del BE).

export interface ProductoProveedor {
  id: number; // id de Elit
  codigo: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  subCategoria: string;
  imagenUrl: string | null;
  link: string | null;
  descripcion: string;
  // Datos de componente de PC según lo que informa Elit (null = no parece un componente)
  componente: (NonNullable<SugerenciaProducto["componente"]> & { wattsEstimados: boolean }) | null;
  moneda: "ARS" | "USD"; // moneda del costo
  costoNeto: number; // sin IVA, con impuestos internos
  costoNetoArs: number | null; // null si está en dólares y no hay cotización
  alicuotaIva: number;
  stock: number; // stock de Elit
  disponible: boolean; // false = Elit ya no lo vende
  publicable: boolean;
  idCategoriaSugerida: number | null; // categoría de la tienda
  publicado: ProductoPublicado | null; // null = no está en la tienda
}

export interface ProductoPublicado {
  idProducto: number;
  activo: boolean;
  componente: string | null; // tipo de componente cargado en la tienda (null = ninguno)
  stock: number;
  modo: "MARGEN" | "FIJO";
  margen: number | null;
  moneda: "ARS" | "USD";
  precioCargado: number; // con IVA, en "moneda", sin ofertas
  precioFinal: number; // lo que paga el cliente: en pesos, con IVA y con la oferta vigente
  ganancia: number | null; // en pesos, sin IVA (negativa = se vende por debajo del costo)
}

export interface EstadoProveedor {
  configurado: boolean; // si el BE tiene las credenciales de Elit
  sincronizando: boolean;
  ultimaSincronizacion: string | null; // ISO
  ultimoError: string | null;
  consultasRestantes: number | null; // del límite mensual de Elit
  total: number;
}

// MARGEN: % de ganancia sobre el costo (el precio sigue al costo). FIJO: precio final con IVA.
export type PrecioReventa =
  | { modo: "MARGEN"; margen: number }
  | { modo: "FIJO"; precio: number; moneda: "ARS" | "USD" };

export type FiltroPublicado = "todos" | "publicados" | "sin_publicar";

export interface FiltrosProveedor {
  q: string;
  categoria: string;
  marca: string;
  estado: FiltroPublicado;
  conStock: boolean;
  page: number;
}

export interface ResultadoImportar {
  publicados: number[];
  sinFoto: number[]; // publicados, pero no se pudo copiar la foto
  errores: { id: number; error: string }[];
}

export const PRODUCTOS_POR_PAGINA_PROVEEDOR = 20;
export const MAX_SELECCION = 100; // máximo que acepta el BE por pedido

export function listarProductosProveedor(f: FiltrosProveedor, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(f.page),
    limit: String(PRODUCTOS_POR_PAGINA_PROVEEDOR),
    estado: f.estado,
    conStock: String(f.conStock),
  });
  if (f.q) params.set("q", f.q);
  if (f.categoria) params.set("categoria", f.categoria);
  if (f.marca) params.set("marca", f.marca);
  return pedir<Paginado<ProductoProveedor>>(`/productos?${params}`, { signal }, urlAdminProveedor);
}

export const obtenerFiltrosProveedor = (signal?: AbortSignal) =>
  pedir<{ categorias: string[]; marcas: string[] }>("/filtros", { signal }, urlAdminProveedor);

export const obtenerEstadoProveedor = (signal?: AbortSignal) =>
  pedir<EstadoProveedor>("/estado", { signal }, urlAdminProveedor);

// Arranca la sincronización y responde enseguida: hay que consultar el estado hasta que termine
export const sincronizarProveedor = () => pedir<EstadoProveedor>("/sincronizar", { method: "POST" }, urlAdminProveedor);

export type ProductoAPublicar = {
  id: number;
  idCategoria: number;
  componente: ProductoInput["componente"];
} & PrecioReventa;

export const importarProductos = (productos: ProductoAPublicar[]) =>
  pedir<ResultadoImportar>("/importar", { method: "POST", body: JSON.stringify({ productos }) }, urlAdminProveedor);

export const cambiarPrecioReventa = (id: number, precio: PrecioReventa) =>
  pedir<ProductoProveedor>(`/productos/${id}/precio`, { method: "PATCH", body: JSON.stringify(precio) }, urlAdminProveedor);
