import type { TFunction } from "i18next";
import type { ProductoInput, TipoComponente } from "../../services/adminProductos";
import type { SugerenciaProducto } from "../../services/analisisIA";

// Datos de componente de PC mientras se editan (los números como texto)
export interface ComponenteEditado {
  idTipo: string; // "" = no es un componente
  watts: string;
  wattsEstimados: boolean; // consumo típico de la tienda, no el del producto
  valores: Record<number, string>; // idAtributo -> valor
}

type Sugerencia = NonNullable<SugerenciaProducto["componente"]> & { wattsEstimados?: boolean };

export function desdeSugerencia(s: Sugerencia | null): ComponenteEditado {
  if (!s) return { idTipo: "", watts: "", wattsEstimados: false, valores: {} };
  return {
    idTipo: String(s.idTipoComponente),
    watts: s.wattsRequeridos === null ? "" : String(s.wattsRequeridos),
    wattsEstimados: s.wattsEstimados ?? false,
    valores: Object.fromEntries(s.atributos.map((a) => [a.idAtributo, a.valor])),
  };
}

// Suma lo que respondió la IA sin pisar lo que ya estaba cargado (lo de Elit o lo que escribió el admin)
export function completarCon(actual: ComponenteEditado, s: Sugerencia): ComponenteEditado {
  // El admin cambió el tipo mientras la IA respondía: esa respuesta ya no sirve
  if (actual.idTipo && actual.idTipo !== String(s.idTipoComponente)) return actual;
  const nuevo = desdeSugerencia(s);
  const cargados = Object.entries(actual.valores).filter(([, valor]) => valor.trim());
  const usarWattsIA = (!actual.watts.trim() || actual.wattsEstimados) && nuevo.watts !== "";
  return {
    idTipo: nuevo.idTipo,
    watts: usarWattsIA ? nuevo.watts : actual.watts,
    wattsEstimados: usarWattsIA ? false : actual.wattsEstimados,
    valores: { ...nuevo.valores, ...Object.fromEntries(cargados) },
  };
}

export const cantidadCargada = (c: ComponenteEditado, tipo: TipoComponente) =>
  tipo.atributos.filter((a) => c.valores[a.id]?.trim()).length;

// Le falta el consumo (que es obligatorio) o más de la mitad de los datos
export const estaIncompleto = (c: ComponenteEditado, tipo: TipoComponente | undefined) =>
  !!tipo && (!c.watts.trim() || cantidadCargada(c, tipo) < tipo.atributos.length / 2);

// Mismas reglas y claves de error que el formulario de productos ("watts", "atributo-<id>")
export function erroresComponente(c: ComponenteEditado, tipo: TipoComponente | undefined, t: TFunction) {
  const errores: Record<string, string> = {};
  if (!tipo) return errores;
  const watts = Number(c.watts);
  if (!c.watts.trim()) errores.watts = t("admin.form.obligatorio");
  else if (!Number.isInteger(watts) || watts < 0 || watts > 2000) errores.watts = t("admin.form.consumoInvalido");
  for (const a of tipo.atributos) {
    const valor = c.valores[a.id]?.trim();
    if (valor && a.numerico && !(Number(valor) >= 0)) errores[`atributo-${a.id}`] = t("admin.form.numeroInvalido");
  }
  return errores;
}

export function aComponenteInput(c: ComponenteEditado, tipo: TipoComponente | undefined): ProductoInput["componente"] {
  if (!tipo) return null;
  return {
    idTipoComponente: tipo.id,
    wattsRequeridos: Number(c.watts),
    atributos: tipo.atributos
      .filter((a) => c.valores[a.id]?.trim())
      .map((a) => ({ idAtributo: a.id, valor: c.valores[a.id].trim() })),
  };
}
