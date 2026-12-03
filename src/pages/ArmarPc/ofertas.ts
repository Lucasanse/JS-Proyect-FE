import type { OfertaVigente, ProductoResumen } from "../../services/productos";

// Precios normales (tachados) de un renglón con cantidad, para pasarle a <Precio oferta={...}>
export function ofertaPorCantidad(oferta: OfertaVigente | null | undefined, cantidad: number) {
  return oferta ? { precioOriginal: oferta.precioOriginal * cantidad, precioFinalOriginal: oferta.precioFinalOriginal * cantidad } : null;
}

// Totales de un armado con las ofertas de hoy y sin ellas (para tachar el total y mostrar el ahorro)
export function totalesConOferta(items: { producto: Pick<ProductoResumen, "precio" | "precioFinal" | "oferta">; cantidad: number }[]) {
  let total = 0;
  let totalFinal = 0;
  let totalSinOferta = 0;
  let totalFinalSinOferta = 0;
  let enOferta = 0;
  for (const { producto, cantidad } of items) {
    total += producto.precio * cantidad;
    totalFinal += producto.precioFinal * cantidad;
    totalSinOferta += (producto.oferta?.precioOriginal ?? producto.precio) * cantidad;
    totalFinalSinOferta += (producto.oferta?.precioFinalOriginal ?? producto.precioFinal) * cantidad;
    if (producto.oferta) enOferta++;
  }
  return { total, totalFinal, totalSinOferta, totalFinalSinOferta, enOferta };
}
