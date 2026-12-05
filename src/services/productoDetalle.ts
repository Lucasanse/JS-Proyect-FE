import i18n from "../locales";
import { urlProductoDetalle } from "./api";
import type { OfertaVigente } from "./productos";

export async function obtenerProductoPorId(
  id: number,
  signal?: AbortSignal,
): Promise<ProductoDetalle> {
  const lang = i18n.resolvedLanguage || "es";

  const res = await fetch(`${urlProductoDetalle}/${id}?lang=${lang}`, {
    signal,
  });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar el producto`);
  return res.json();
}
export interface AtributoComponente {
  nombre: string;
  valor: string;
  unidad: string | null;
  numerico: boolean;
  mejorValor: "MAYOR" | "MENOR" | null; // en el comparador: qué valor conviene (null: no se destaca)
}
export interface CategoriaResumen {
  id: number;
  nombre: string;
}
interface ProductoComun {
  id: number;
  nombre: string;
  descripcion: string;
  marca: string;
  precio: number; // sin IVA
  precioFinal: number; // con IVA
  alicuotaIva: number; // 21 o 10.5
  oferta: OfertaVigente | null; // precio y precioFinal ya tienen el descuento
  stock: number;
  imagenUrl: string | null;
  nuevoIngreso: boolean;
  disponible: boolean;
  categoria: CategoriaResumen;
}
export type ProductoDetalle = ProductoComun &
  (
    | {
        esComponentePC: true;
        tipoComponente: string;
        wattsRequeridos: number;
        atributos: AtributoComponente[];
      }
    | {
        esComponentePC: false;
        tipoComponente: null;
        wattsRequeridos: null;
        atributos: [];
      }
  );
