import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ProductoComparado } from "../../services/comparador.types";
import {
  compararConIA,
  ComparacionIAError,
  type ComparacionIA as Comparacion,
} from "../../services/comparadorIA";

interface ComparacionIAProps {
  productos: ProductoComparado[]; // exactamente 2
}

type Estado =
  | { tipo: "inicial" }
  | { tipo: "cargando" }
  | { tipo: "listo"; comparacion: Comparacion }
  | { tipo: "error"; mensaje: string };

// La IA solo se llama al apretar el botón. Si cambian los productos o el idioma, vuelve al botón.
export const ComparacionIA = ({ productos }: ComparacionIAProps) => {
  const { t, i18n } = useTranslation();
  const idioma = i18n.resolvedLanguage === "en" ? "en" : "es";
  const pedido = useRef<AbortController | null>(null);

  // El estado queda asociado a los productos e idioma con que se pidió: si cambian, se ve el botón de nuevo
  const clave = `${productos.map((p) => p.id).join("-")}-${idioma}`;
  const [guardado, setGuardado] = useState<{ clave: string; estado: Estado }>({
    clave,
    estado: { tipo: "inicial" },
  });
  const estado: Estado = guardado.clave === clave ? guardado.estado : { tipo: "inicial" };

  // Si cambian los productos o el idioma (o se sale de la página), se cancela el pedido en curso
  useEffect(() => () => pedido.current?.abort(), [clave]);

  if (productos.length !== 2) return null;

  const comparar = async () => {
    pedido.current?.abort();
    const controlador = new AbortController();
    pedido.current = controlador;
    const setEstado = (nuevo: Estado) => setGuardado({ clave, estado: nuevo });
    setEstado({ tipo: "cargando" });
    try {
      const comparacion = await compararConIA(
        [productos[0].id, productos[1].id],
        idioma,
        controlador.signal,
      );
      setEstado({ tipo: "listo", comparacion });
    } catch (e) {
      if (controlador.signal.aborted) return;
      const status = e instanceof ComparacionIAError ? e.status : 0;
      const limitePropio = e instanceof ComparacionIAError && e.codigo === "LIMITE_COMPARACIONES";
      setEstado({
        tipo: "error",
        mensaje: limitePropio
          ? t("comparacionIA.errorLimite")
          : status === 429
            ? t("comparacionIA.errorSinCupo")
            : t("comparacionIA.error"),
      });
    }
  };

  if (estado.tipo !== "listo") {
    return (
      <div className="flex flex-col items-center gap-2 p-4 rounded-xl border border-line bg-surface-alt/30 text-center">
        <button
          type="button"
          onClick={comparar}
          disabled={estado.tipo === "cargando"}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-surface text-sm font-semibold hover:bg-primary-dark disabled:opacity-60 disabled:cursor-wait transition-colors"
        >
          {estado.tipo === "cargando" ? (
            <>
              <span
                aria-hidden
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
              {t("comparacionIA.cargando")}
            </>
          ) : (
            t("comparacionIA.boton")
          )}
        </button>
        {estado.tipo === "error" ? (
          <p role="alert" className="text-xs text-red-600">
            {estado.mensaje}
          </p>
        ) : (
          <p className="text-xs text-muted">{t("comparacionIA.ayuda")}</p>
        )}
      </div>
    );
  }

  const { comparacion } = estado;
  return (
    <section
      aria-label={t("comparacionIA.titulo")}
      className="p-4 sm:p-5 rounded-xl border border-line bg-surface shadow-sm space-y-4 animate-fade-in"
    >
      <h2 className="text-sm font-bold text-ink">{t("comparacionIA.titulo")}</h2>

      <p className="text-sm text-ink leading-relaxed">{comparacion.resumen}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {comparacion.opciones.map((opcion) => {
          const producto = productos.find((p) => p.id === opcion.idProducto);
          if (!producto) return null;
          return (
            <div
              key={opcion.idProducto}
              className="p-3 rounded-lg border border-line bg-surface-alt/40"
            >
              <p className="text-xs font-bold text-accent mb-1 line-clamp-2">
                {t("comparacionIA.elegi", { nombre: producto.nombre })}
              </p>
              <p className="text-sm text-ink">{opcion.texto}</p>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-muted">{t("comparacionIA.aviso")}</p>
    </section>
  );
};
