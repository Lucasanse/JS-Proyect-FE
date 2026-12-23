import type { PrecioReventa, ProductoProveedor } from "../../services/adminProveedor";

// Precio de venta de un producto del proveedor mientras se edita (los números como texto)
export interface PrecioEditado {
  modo: "MARGEN" | "FIJO";
  margen: string;
  precio: string; // final, con IVA
  moneda: "ARS" | "USD";
}

export const MARGEN_INICIAL = "30";

export const precioInicial = (p: ProductoProveedor): PrecioEditado => ({
  modo: p.publicado?.modo ?? "MARGEN",
  margen: p.publicado ? String(p.publicado.margen ?? "") : MARGEN_INICIAL,
  precio: p.publicado?.modo === "FIJO" ? String(p.publicado.precioCargado) : "",
  moneda: p.publicado?.modo === "FIJO" ? p.publicado.moneda : "ARS",
});

// null = falta completar o no es válido
export function aPrecioReventa(e: PrecioEditado): PrecioReventa | null {
  if (e.modo === "MARGEN") {
    const margen = Number(e.margen);
    return e.margen.trim() !== "" && margen >= 0 && margen <= 1000 ? { modo: "MARGEN", margen } : null;
  }
  const precio = Number(e.precio);
  return precio > 0 && precio <= 99_999_999.99 ? { modo: "FIJO", precio, moneda: e.moneda } : null;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

// Vista previa en pesos de lo que va a calcular el BE. null si falta un dato o la cotización.
export function calcularReventa(p: ProductoProveedor, reventa: PrecioReventa | null, cotizacion: number | null) {
  if (!reventa || p.costoNetoArs === null) return null;
  const moneda = reventa.modo === "MARGEN" ? p.moneda : reventa.moneda;
  const aPesos = moneda === "USD" ? cotizacion : 1;
  if (!aPesos) return null;
  const factorIva = 1 + p.alicuotaIva / 100;

  const cargado = reventa.modo === "MARGEN" ? redondear(p.costoNeto * (1 + reventa.margen / 100)) : reventa.precio;
  const pesos = redondear(cargado * aPesos);
  const neto = reventa.modo === "MARGEN" ? pesos : redondear(pesos / factorIva);
  const final = reventa.modo === "MARGEN" ? redondear(pesos * factorIva) : pesos;
  return { final, ganancia: redondear(neto - p.costoNetoArs) };
}
