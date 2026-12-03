import { useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import Campo from "./Campo";
import { claseInput, sinFlechas } from "./estilosForm";
import { formatearArs } from "../../services/moneda";
import {
  ApiError,
  guardarOferta,
  quitarOferta,
  type ProductoAdmin,
  type TipoOferta,
} from "../../services/adminProductos";

interface Props {
  producto: ProductoAdmin;
  onCerrar: () => void;
  onGuardado: (producto: ProductoAdmin, quitada: boolean) => void;
}

// ISO -> valor de <input type="datetime-local"> (hora local)
function aInputFecha(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

// Valor de <input type="datetime-local"> -> ISO (o null si está vacío)
const aIso = (valor: string) => (valor ? new Date(valor).toISOString() : null);

// Cargar, cambiar o quitar la oferta de un producto.
// El precio con descuento lo calcula el BE; acá solo se muestra una vista previa.
export default function OfertaModal({ producto, onCerrar, onGuardado }: Props) {
  const { t } = useTranslation();
  const oferta = producto.oferta;
  const [tipo, setTipo] = useState<TipoOferta>(oferta?.tipo ?? "PORCENTAJE");
  const [valor, setValor] = useState(oferta ? String(oferta.valor) : "");
  const [inicio, setInicio] = useState(aInputFecha(oferta?.inicio ?? null));
  const [fin, setFin] = useState(aInputFecha(oferta?.fin ?? null));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [procesando, setProcesando] = useState(false);

  // Precio normal con IVA (el BE lo manda siempre que hay oferta; si no, se calcula)
  const normal =
    oferta?.precioFinalNormal ??
    (producto.ivaIncluido ? producto.precio : Math.round(producto.precio * (1 + producto.alicuotaIva / 100) * 100) / 100);
  const numero = Number(valor.replace(",", "."));
  const vistaPrevia =
    valor && Number.isFinite(numero) && numero > 0
      ? tipo === "PORCENTAJE"
        ? Math.round(normal * (1 - numero / 100) * 100) / 100
        : numero
      : null;

  const ejecutar = async (accion: () => Promise<void>) => {
    setError("");
    setErrores({});
    setProcesando(true);
    try {
      await accion();
    } catch (e) {
      if (e instanceof ApiError && e.detalles.length > 0) {
        setErrores(Object.fromEntries(e.detalles.map((d) => [String(d.path[0]), d.message])));
      } else {
        setError(e instanceof Error ? e.message : t("admin.errorGenerico"));
      }
    } finally {
      setProcesando(false);
    }
  };

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    ejecutar(async () => {
      const actualizado = await guardarOferta(producto.id, { tipo, valor: numero, inicio: aIso(inicio), fin: aIso(fin) });
      onGuardado(actualizado, false);
    });
  };

  const quitar = () =>
    ejecutar(async () => {
      onGuardado(await quitarOferta(producto.id), true);
    });

  return (
    <Modal titulo={t("admin.oferta.titulo", { nombre: producto.nombre })} onCerrar={onCerrar} bloqueado={procesando} cerrarAlClicFuera={false}>
      <form onSubmit={guardar} className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
        <p className="text-sm text-muted">
          {t("admin.oferta.precioNormal")}: <strong className="text-ink">{formatearArs(normal)}</strong> {t("admin.oferta.conIva")}
        </p>

        <div role="radiogroup" aria-label={t("admin.oferta.tipo")} className="flex rounded-lg border border-line bg-surface p-1">
          {(["PORCENTAJE", "PRECIO_FINAL"] as const).map((op) => (
            <button
              key={op}
              type="button"
              role="radio"
              aria-checked={tipo === op}
              onClick={() => setTipo(op)}
              className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tipo === op ? "bg-primary text-white" : "text-muted hover:text-ink"
              }`}
            >
              {t(`admin.oferta.tipos.${op}`)}
            </button>
          ))}
        </div>

        <Campo
          id="oferta-valor"
          label={tipo === "PORCENTAJE" ? t("admin.oferta.porcentaje") : t("admin.oferta.precioFinal")}
          error={errores.valor}
          requerido
        >
          <div className="relative">
            {tipo === "PRECIO_FINAL" && <span className="absolute top-1/2 left-3 -translate-y-1/2 text-muted">$</span>}
            <input
              id="oferta-valor"
              data-autofocus
              type="number"
              inputMode="decimal"
              min={tipo === "PORCENTAJE" ? 1 : 0.01}
              max={tipo === "PORCENTAJE" ? 99 : undefined}
              step={tipo === "PORCENTAJE" ? 1 : 0.01}
              required
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              aria-describedby={errores.valor ? "oferta-valor-error" : undefined}
              className={`${claseInput(errores.valor)} ${sinFlechas} ${tipo === "PRECIO_FINAL" ? "pl-7" : "pr-8"}`}
            />
            {tipo === "PORCENTAJE" && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-muted">%</span>}
          </div>
        </Campo>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo id="oferta-inicio" label={t("admin.oferta.inicio")} error={errores.inicio} ayuda={t("admin.oferta.ayudaInicio")}>
            <input
              id="oferta-inicio"
              type="datetime-local"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
              className={claseInput(errores.inicio)}
            />
          </Campo>
          <Campo id="oferta-fin" label={t("admin.oferta.fin")} error={errores.fin} ayuda={t("admin.oferta.ayudaFin")}>
            <input
              id="oferta-fin"
              type="datetime-local"
              value={fin}
              onChange={(e) => setFin(e.target.value)}
              className={claseInput(errores.fin)}
            />
          </Campo>
        </div>

        {vistaPrevia !== null && (
          <p className="rounded-lg bg-surface-alt px-3 py-2 text-sm">
            {vistaPrevia < normal ? (
              <>
                {t("admin.oferta.quedaEn")}{" "}
                <span className="text-muted line-through">{formatearArs(normal)}</span>{" "}
                <strong className="text-primary">{formatearArs(vistaPrevia)}</strong>{" "}
                ({Math.round((1 - vistaPrevia / normal) * 100)}% OFF)
              </>
            ) : (
              <span className="text-red-600">{t("admin.oferta.noBaja")}</span>
            )}
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
          {oferta && (
            <button
              type="button"
              onClick={quitar}
              disabled={procesando}
              className="mr-auto cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {t("admin.oferta.quitar")}
            </button>
          )}
          <button
            type="button"
            onClick={onCerrar}
            disabled={procesando}
            className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 font-semibold text-ink hover:bg-line disabled:opacity-50"
          >
            {t("admin.cancelar")}
          </button>
          <button
            type="submit"
            disabled={procesando}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {procesando ? t("admin.oferta.guardando") : t("admin.oferta.guardar")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
