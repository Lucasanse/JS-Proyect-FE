import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ProductoComparado } from "../../services/comparador.types";
import { useCotizacion } from "../../services/cotizacion";
import { aUsd, formatearArs, formatearUsd, useConImpuestos, useMoneda } from "../../services/moneda";

interface TablaComparativaProps {
  productos: ProductoComparado[];
}

type MejorValor = "MAYOR" | "MENOR";

interface Fila {
  clave: string;
  nombre: string;
  valores: (string | null)[]; // uno por producto, null si no tiene el dato
  // Precio y atributos numéricos con un valor que conviene (lo define el BE): el resto no se destaca.
  // "pista" es la clave del texto que explica la etiqueta al pasar el mouse.
  comparacion: { numeros: (number | null)[]; mejor: MejorValor; pista?: string } | null;
}

// Los atributos numéricos se guardan como número ("3.5"); por las dudas se acepta la coma decimal
const aNumero = (valor: string | undefined): number | null => {
  if (valor === undefined) return null;
  const n = Number(valor.trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

// Índice del mejor valor y cuánto mejor es (en %) respecto del otro. null si son iguales o falta un dato.
function mejorDe(numeros: (number | null)[], mejor: MejorValor) {
  const [a, b] = numeros;
  if (a === null || b === null || a === b) return null;
  const indice = (mejor === "MAYOR") === a > b ? 0 : 1;
  const ganador = numeros[indice]!;
  const otro = numeros[1 - indice]!;
  // Contra 0 no hay porcentaje que tenga sentido (ej: 2 ranuras M.2 contra 0)
  const porcentaje = otro === 0 ? null : Math.round((Math.abs(ganador - otro) / Math.abs(otro)) * 100);
  return { indice, porcentaje };
}

export const TablaComparativa = ({ productos }: TablaComparativaProps) => {
  const { t } = useTranslation();
  // El precio se ve en la moneda elegida y con o sin impuestos, igual que en el resto del sitio
  const moneda = useMoneda();
  const conImpuestos = useConImpuestos();
  const cotizacion = useCotizacion();

  const filas = useMemo<Fila[]>(() => {
    const resultado: Fila[] = [];

    if (productos.some((p) => p.precio)) {
      // Se compara el mismo monto que se muestra (con o sin impuestos): gana el más barato
      const pesos = productos.map((p) => (p.precio ? (conImpuestos ? p.precioFinal : p.precio) : null));
      resultado.push({
        clave: "precio",
        nombre: t("tablaComparativa.precio"),
        valores: productos.map((p, i) => {
          const monto = pesos[i];
          if (monto === null) return null;
          const texto =
            moneda === "USD" && cotizacion ? formatearUsd(aUsd(monto, cotizacion.valor)) : formatearArs(monto);
          const alicuota = String(p.alicuotaIva).replace(".", ",");
          return `${texto} ${conImpuestos ? `(${t("precio.impuestosIncluidos")})` : `(${t("precio.masIva", { alicuota })})`}`;
        }),
        comparacion: { numeros: pesos, mejor: "MENOR", pista: "tablaComparativa.masBarato" },
      });
    }

    if (productos.some((p) => p.wattsRequeridos && p.wattsRequeridos > 0)) {
      resultado.push({
        clave: "consumo",
        nombre: t("tablaComparativa.consumo"),
        valores: productos.map((p) => (p.wattsRequeridos ? `${p.wattsRequeridos} W` : null)),
        comparacion: null,
      });
    }

    // Atributos en el orden en que aparecen, sin repetir
    const nombres = [...new Set(productos.flatMap((p) => p.atributos?.map((a) => a.nombre) ?? []))];
    for (const nombre of nombres) {
      const atributos = productos.map((p) => p.atributos?.find((a) => a.nombre === nombre));
      const definicion = atributos.find((a) => a !== undefined);
      resultado.push({
        clave: `atributo:${nombre}`,
        nombre,
        valores: atributos.map((a) => (a ? `${a.valor} ${a.unidad ?? ""}`.trim() : null)),
        comparacion:
          definicion?.numerico && definicion.mejorValor
            ? { numeros: atributos.map((a) => aNumero(a?.valor)), mejor: definicion.mejorValor }
            : null,
      });
    }
    return resultado;
  }, [productos, t, moneda, conImpuestos, cotizacion]);

  // Bloqueo estricto: la tabla solo existe si hay exactamente 2 productos
  if (productos.length !== 2) return null;

  // Periféricos y otros productos sin especificaciones cargadas: la tabla solo tendría el precio
  const sinEspecificaciones = productos.every((p) => !p.atributos?.length && !p.wattsRequeridos);

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-line bg-surface shadow-sm">
      {/* min-w-[600px] fuerza a que la tabla mantenga su ancho en móviles, activando el scroll horizontal nativo */}
      <table className="w-full text-left border-collapse min-w-[600px] sm:min-w-full">
        <thead>
          <tr className="bg-surface-alt/50 border-b border-line">
            <th className="p-4 font-bold text-xs text-ink w-1/3">
              {t("tablaComparativa.especificaciones", "Especificaciones")}
            </th>
            {productos.map((prod) => (
              <th key={prod.id} className="p-4 text-xs w-1/3">
                <span className="text-[10px] text-accent uppercase block truncate">
                  {prod.marca}
                </span>
                <span
                  className="font-bold text-ink line-clamp-2"
                  title={prod.nombre}
                >
                  {prod.nombre}
                </span>
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-line/50">
          {filas.map((fila) => {
            const mejor = fila.comparacion
              ? mejorDe(fila.comparacion.numeros, fila.comparacion.mejor)
              : null;
            const menorEsMejor = fila.comparacion?.mejor === "MENOR";
            const pista =
              fila.comparacion?.pista ??
              (menorEsMejor ? "tablaComparativa.mejorMenor" : "tablaComparativa.mejorMayor");
            // Si los dos tienen el mismo valor, la fila se atenúa para que resalten las diferencias
            const iguales = fila.valores.every((v) => v !== null && v === fila.valores[0]);

            return (
              <tr
                key={fila.clave}
                className={`hover:bg-surface-alt/20 transition-colors ${iguales ? "opacity-50" : ""}`}
              >
                <td className="p-4 text-xs font-semibold text-muted bg-surface-alt/10">
                  {fila.nombre}
                </td>

                {fila.valores.map((valor, colIdx) => {
                  const esMejor = mejor?.indice === colIdx;
                  return (
                    <td
                      key={colIdx}
                      className="p-4 text-xs text-ink align-middle"
                    >
                      <div className="flex flex-wrap items-center">
                        {valor === null ? (
                          <span className="text-muted italic">{t("tablaComparativa.sinDato")}</span>
                        ) : (
                          <span className={esMejor ? "font-bold" : ""}>{valor}</span>
                        )}
                        {esMejor && mejor.porcentaje !== null && (
                          <span
                            className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap inline-block mt-1 sm:mt-0 bg-green-500/10 text-green-600 border border-green-500/20"
                            title={t(pista, { diff: mejor.porcentaje })}
                          >
                            {menorEsMejor ? "−" : "+"}
                            {mejor.porcentaje}%
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {sinEspecificaciones && (
        <p className="px-4 py-3 border-t border-line/50 text-xs text-muted">
          {t("tablaComparativa.sinEspecificaciones")}
        </p>
      )}
    </div>
  );
};
