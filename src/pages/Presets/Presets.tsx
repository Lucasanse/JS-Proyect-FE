import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Precio from "../../components/Precio/Precio";
import BadgeOferta from "../../components/Precio/BadgeOferta";
import EtiquetaOfertas from "../../components/Precio/EtiquetaOfertas";
import BotonPresupuesto from "../../components/Documentos/BotonPresupuesto";
import ErrorCarga from "../../components/ServicioTecnico/ErrorCarga";
import { useToast } from "../../components/Toast/toastContext";
import { useSession } from "../../services/auth-client";
import { PASOS_ARMADOR, eliminarPreset, listarPresets, type PresetArmado } from "../../services/armador";
import { guardarEnPestana, leerServicios, separarArmado } from "../ArmarPc/armadoPestana";
import { useTextosArmador } from "../ArmarPc/textosArmador";
import { ofertaPorCantidad, totalesConOferta } from "../ArmarPc/ofertas";

// /presets: los armados que guardó el usuario, con lo que lleva cada uno.
// "Abrir en el armador" lo deja cargado en la pestaña y va a /armar-pc, que lo vuelve a validar.
export default function Presets() {
  const { t, i18n } = useTranslation();
  const { data: session, isPending } = useSession();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const [presets, setPresets] = useState<PresetArmado[] | null>(null);
  const [error, setError] = useState("");
  const [reintento, setReintento] = useState(0);
  const [eliminando, setEliminando] = useState<number | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    listarPresets(controller.signal)
      .then((data) => {
        setPresets(data);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : t("armarPc.errorArmados"));
      });
    return () => controller.abort();
  }, [userId, reintento, i18n.resolvedLanguage, t]);

  const abrir = (preset: PresetArmado) => {
    // Lo que no tiene stock no se lleva al armador; si queda menos de lo guardado, se lleva lo que hay
    const disponibles = preset.componentes
      .filter((c) => c.producto.stock > 0)
      .map((c) => ({ ...c, cantidad: Math.min(c.cantidad, c.producto.stock) }));
    const quitados = preset.componentes.length - disponibles.length;
    if (quitados > 0) mostrarToast(t("presets.quitadosSinStock", { count: quitados }), "info");
    const { seleccion, perifericos } = separarArmado(disponibles);
    // Los servicios elegidos no se guardan en el armado: se mantienen los que ya estaban
    guardarEnPestana(seleccion, perifericos, leerServicios());
    navigate("/armar-pc");
  };

  const eliminar = async (preset: PresetArmado) => {
    if (!window.confirm(t("presets.confirmarEliminar", { nombre: preset.nombre }))) return;
    setEliminando(preset.id);
    try {
      await eliminarPreset(preset.id);
      setPresets((actuales) => actuales?.filter((p) => p.id !== preset.id) ?? null);
      mostrarToast(t("presets.eliminado", { nombre: preset.nombre }), "exito");
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : t("armarPc.errorEliminar"), "error");
    } finally {
      setEliminando(null);
    }
  };

  return (
    <section className="w-full flex-1 bg-surface-alt">
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-ink">{t("presets.titulo")}</h1>
        <p className="mt-2 text-muted">{t("presets.subtitulo")}</p>

        {isPending ? (
          <Esqueleto />
        ) : !session ? (
          <p className="mt-6 rounded-xl border border-line bg-surface p-4 text-muted">
            <Link to="/login" className="font-semibold text-primary hover:underline">
              {t("armarPc.iniciaSesion")}
            </Link>{" "}
            {t("presets.paraVer")}
          </p>
        ) : error ? (
          <ErrorCarga mensaje={error} onReintentar={() => setReintento((r) => r + 1)} />
        ) : !presets ? (
          <Esqueleto />
        ) : presets.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-line bg-surface px-4 py-12 text-center">
            <p className="text-muted">{t("presets.sinArmados")}</p>
            <Link
              to="/armar-pc"
              className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark"
            >
              {t("presets.armarUno")}
            </Link>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {presets.map((preset) => (
              <li key={preset.id}>
                <TarjetaPreset
                  preset={preset}
                  eliminando={eliminando === preset.id}
                  onAbrir={() => abrir(preset)}
                  onEliminar={() => eliminar(preset)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function TarjetaPreset({
  preset,
  eliminando,
  onAbrir,
  onEliminar,
}: {
  preset: PresetArmado;
  eliminando: boolean;
  onAbrir: () => void;
  onEliminar: () => void;
}) {
  const { t } = useTranslation();
  const textos = useTextosArmador();
  // En el orden de los pasos del armador
  const componentes = [...preset.componentes].sort(
    (a, b) => PASOS_ARMADOR.indexOf(a.producto.paso) - PASOS_ARMADOR.indexOf(b.producto.paso),
  );
  // Con las ofertas de hoy; si alguna pieza está en oferta, el total normal se muestra tachado
  const { total, totalFinal, totalSinOferta, totalFinalSinOferta, enOferta } = totalesConOferta(componentes);
  // Productos que ya no alcanzan para el armado (sin stock o con menos de lo guardado)
  const sinStock = componentes.filter((c) => c.producto.stock < c.cantidad);

  return (
    <article
      className={`flex h-full flex-col rounded-xl border bg-surface p-4 shadow-sm ${
        sinStock.length > 0 ? "border-primary/40" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 truncate text-lg font-bold text-ink" title={preset.nombre}>
          {preset.nombre}
        </h2>
        {enOferta > 0 && <EtiquetaOfertas cantidad={enOferta} />}
      </div>
      <p className="text-xs text-muted">
        {t("armarPc.resumenArmado", { count: componentes.length, watts: preset.potenciaWatts })}
      </p>

      {sinStock.length > 0 && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-primary/20 bg-primary-light p-3 text-sm text-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true">
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
          <p>
            <span className="font-semibold">{t("presets.sinStockTitulo", { count: sinStock.length })}</span>{" "}
            {t("presets.sinStockAyuda")}
          </p>
        </div>
      )}

      <ul className="mt-3 divide-y divide-line text-sm">
        {componentes.map(({ producto, cantidad }) => (
          <li key={producto.id} className="flex items-center gap-3 py-1.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-white">
              {producto.imagenUrl && (
                <img src={producto.imagenUrl} alt="" loading="lazy" className="h-full w-full object-contain p-0.5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">{textos.tipo(producto.paso)}</p>
              <p className={`truncate ${producto.stock < cantidad ? "text-muted" : "text-ink"}`} title={producto.nombre}>
                {cantidad > 1 && `${cantidad} × `}
                {producto.nombre}
              </p>
              {producto.oferta && <BadgeOferta porcentaje={producto.oferta.porcentaje} className="mt-0.5" />}
              {producto.stock < cantidad && (
                <p className="text-xs font-semibold text-primary">
                  {producto.stock === 0
                    ? t("presets.sinStock")
                    : t("presets.stockInsuficiente", { count: producto.stock })}
                </p>
              )}
            </div>
            <Precio
              precio={producto.precio * cantidad}
              precioFinal={producto.precioFinal * cantidad}
              oferta={ofertaPorCantidad(producto.oferta, cantidad)}
              className={`shrink-0 text-right ${producto.oferta ? "font-semibold text-primary" : "text-ink"}`}
            />
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-3">
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <span className="font-semibold text-ink">{t("armarPc.total")}</span>
          <Precio
            precio={total}
            precioFinal={totalFinal}
            oferta={enOferta > 0 ? { precioOriginal: totalSinOferta, precioFinalOriginal: totalFinalSinOferta } : null}
            etiquetaIva
            className="text-right text-xl font-bold text-primary"
          />
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onAbrir}
            className="flex-1 cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            {t("presets.abrir")}
          </button>
          <button
            type="button"
            disabled={eliminando}
            onClick={onEliminar}
            className="cursor-pointer rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("armarPc.eliminar")}
          </button>
        </div>
        <div className="mt-2">
          <BotonPresupuesto
            origen={() => ({ origen: "preset", idPreset: preset.id })}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>
    </article>
  );
}

function Esqueleto() {
  return (
    <ul className="mt-6 grid gap-4 md:grid-cols-2" aria-hidden>
      {[0, 1].map((i) => (
        <li key={i} className="h-72 animate-pulse rounded-xl bg-surface" />
      ))}
    </ul>
  );
}
