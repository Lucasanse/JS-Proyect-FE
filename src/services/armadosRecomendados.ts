// Es la misma instancia que inicializa src/i18n.js
import i18n from "i18next";
import { urlAdminArmadosRecomendados } from "./api";
import { pedir } from "./adminProductos";
import type { ArmadoRecomendado, ComponenteElegido, IconoArmado } from "./armador";

// Administración de los armados recomendados de la guía (ver armadosRecomendados.controller.ts en el BE).
// Los componentes se eligen en el armador (/armar-pc), que chequea la compatibilidad.

export interface ArmadoRecomendadoAdmin extends ArmadoRecomendado {
  // Los textos tal como están cargados (nombre y descripcion vienen en el idioma de la página)
  textos: { nombre: string; nombreEN: string | null; descripcion: string; descripcionEN: string | null };
}

export interface TextosArmadoInput {
  nombre: string;
  nombreEN: string;
  descripcion: string;
  descripcionEN: string;
  icono: IconoArmado;
  activo: boolean;
}

// Formulario vacío de un armado nuevo
export const TEXTOS_VACIOS: TextosArmadoInput = {
  nombre: "",
  nombreEN: "",
  descripcion: "",
  descripcionEN: "",
  icono: "rayo",
  activo: true,
};

export type ArmadoRecomendadoInput = TextosArmadoInput & { componentes: ComponenteElegido[] };

const conLang = (path = "") => `${path}?${new URLSearchParams({ lang: i18n.resolvedLanguage || "es" })}`;

const aSeleccion = (componentes: ComponenteElegido[]) =>
  componentes.map((c) => ({ idProducto: c.producto.id, cantidad: c.cantidad }));

export const listarArmadosAdmin = (signal?: AbortSignal) =>
  pedir<ArmadoRecomendadoAdmin[]>(conLang(), { signal }, urlAdminArmadosRecomendados);

export const crearArmadoRecomendado = ({ componentes, ...textos }: ArmadoRecomendadoInput) =>
  pedir<ArmadoRecomendadoAdmin>(
    conLang(),
    { method: "POST", body: JSON.stringify({ ...textos, seleccion: aSeleccion(componentes) }) },
    urlAdminArmadosRecomendados,
  );

export const actualizarArmadoRecomendado = (
  id: number,
  { componentes, ...datos }: Partial<TextosArmadoInput> & { componentes?: ComponenteElegido[] },
) =>
  pedir<ArmadoRecomendadoAdmin>(
    conLang(`/${id}`),
    {
      method: "PATCH",
      body: JSON.stringify({ ...datos, ...(componentes && { seleccion: aSeleccion(componentes) }) }),
    },
    urlAdminArmadosRecomendados,
  );

export const eliminarArmadoRecomendado = (id: number) =>
  pedir<void>(`/${id}`, { method: "DELETE" }, urlAdminArmadosRecomendados);

// ids: todos los armados, en el orden nuevo
export const ordenarArmadosRecomendados = (ids: number[]) =>
  pedir<ArmadoRecomendadoAdmin[]>(
    conLang("/orden"),
    { method: "PUT", body: JSON.stringify({ ids }) },
    urlAdminArmadosRecomendados,
  );
