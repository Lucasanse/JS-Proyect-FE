import type { DatosComponenteIA } from "../../services/analisisIA";
import type { ProductoProveedor } from "../../services/adminProveedor";
import type { ComponenteEditado } from "./componente";

// Lo que se le manda a la IA para identificar un producto de Elit. Si ya hay un tipo elegido, completa ese.
export const datosParaIA = (p: ProductoProveedor, c: ComponenteEditado): DatosComponenteIA => ({
  nombre: p.nombre,
  marca: p.marca,
  codigo: p.sku,
  descripcion: p.descripcion,
  idTipoComponente: c.idTipo ? Number(c.idTipo) : null,
});
