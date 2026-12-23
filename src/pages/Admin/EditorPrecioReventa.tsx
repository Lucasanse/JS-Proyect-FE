import { useTranslation } from "react-i18next";
import InputPrecio from "./InputPrecio";
import { claseInput, sinFlechas } from "./estilosForm";
import { aPrecioReventa, calcularReventa, type PrecioEditado } from "./precioReventa";
import { formatearArs } from "../../services/moneda";
import { useCotizacion } from "../../services/cotizacion";
import type { ProductoProveedor } from "../../services/adminProveedor";

interface Props {
  producto: ProductoProveedor;
  valor: PrecioEditado;
  onCambiar: (valor: PrecioEditado) => void;
  mostrarError: boolean; // marca en rojo si falta completarlo
}

// Cómo se calcula el precio de venta (% de ganancia o precio final) y cuánto queda
export default function EditorPrecioReventa({ producto, valor, onCambiar, mostrarError }: Props) {
  const { t } = useTranslation();
  const cotizacion = useCotizacion();
  const reventa = aPrecioReventa(valor);
  const calculo = calcularReventa(producto, reventa, cotizacion?.valor ?? null);
  const error = mostrarError && !reventa ? t("admin.proveedor.precioInvalido") : undefined;
  const id = `reventa-${producto.id}`;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <select
          value={valor.modo}
          onChange={(e) => onCambiar({ ...valor, modo: e.target.value as PrecioEditado["modo"] })}
          aria-label={t("admin.proveedor.modo")}
          className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-ink outline-none focus:border-primary"
        >
          <option value="MARGEN">{t("admin.proveedor.modos.MARGEN")}</option>
          <option value="FIJO">{t("admin.proveedor.modos.FIJO")}</option>
        </select>

        {valor.modo === "MARGEN" ? (
          <div className="relative w-28">
            <input
              id={id}
              type="number"
              inputMode="decimal"
              min={0}
              max={1000}
              step="any"
              value={valor.margen}
              onChange={(e) => onCambiar({ ...valor, margen: e.target.value })}
              aria-label={t("admin.proveedor.margen")}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : undefined}
              className={`${claseInput(error)} ${sinFlechas} pr-7`}
            />
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-muted">%</span>
          </div>
        ) : (
          <>
            <select
              value={valor.moneda}
              onChange={(e) => onCambiar({ ...valor, moneda: e.target.value as PrecioEditado["moneda"] })}
              aria-label={t("admin.proveedor.moneda")}
              className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-ink outline-none focus:border-primary"
            >
              <option value="ARS">$</option>
              <option value="USD">US$</option>
            </select>
            <div className="w-36">
              <InputPrecio
                id={id}
                name={id}
                value={valor.precio}
                onValor={(precio) => onCambiar({ ...valor, precio })}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
                className={claseInput(error)}
              />
            </div>
          </>
        )}
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
      {calculo && (
        <p className="mt-1.5 text-sm text-muted">
          {t("admin.proveedor.seVendeA")} <strong className="text-ink">{formatearArs(calculo.final)}</strong>{" "}
          {t("admin.proveedor.conIva")} ·{" "}
          <span className={calculo.ganancia < 0 ? "font-semibold text-red-600" : "text-green-700"}>
            {calculo.ganancia < 0
              ? t("admin.proveedor.perdes", { monto: formatearArs(-calculo.ganancia) })
              : t("admin.proveedor.ganas", { monto: formatearArs(calculo.ganancia) })}
          </span>
        </p>
      )}
    </div>
  );
}
