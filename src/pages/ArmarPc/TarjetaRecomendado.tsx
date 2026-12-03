import { useTranslation } from "react-i18next";
import Precio from "../../components/Precio/Precio";
import BadgeOferta from "../../components/Precio/BadgeOferta";
import EtiquetaOfertas from "../../components/Precio/EtiquetaOfertas";
import IconoArmado from "../../components/IconoArmado/IconoArmado";
import type { ArmadoRecomendado, ComponenteRecomendado } from "../../services/armador";
import { useTextosArmador } from "./textosArmador";
import { ofertaPorCantidad } from "./ofertas";

interface Props {
  armado: ArmadoRecomendado;
  resaltado: boolean; // el que eligió en "¿Para qué vas a usar la PC?"
  onUsar: () => void;
}

// Un armado recomendado de la guía: para qué sirve, sus componentes con foto y precio,
// el total (con las ofertas de hoy), el consumo y el botón para cargarlo en el armador.
// Si un componente no se puede comprar, lo avisa y ofrece el reemplazo sugerido.
export default function TarjetaRecomendado({ armado, resaltado, onUsar }: Props) {
  const { t } = useTranslation();
  const conProblemas = armado.componentes.filter((c) => c.estado !== "OK");
  const hayOferta = armado.totalFinalSinOferta > armado.totalFinal;
  const enOferta = armado.componentes.filter((c) => c.producto.oferta).length;

  return (
    <article
      id={`armado-${armado.id}`}
      aria-labelledby={`armado-${armado.id}-titulo`}
      className={`flex h-full scroll-mt-24 flex-col rounded-2xl border bg-surface p-5 shadow-sm transition-shadow ${
        resaltado ? "border-primary shadow-lg ring-2 ring-primary/25" : "border-line"
      }`}
    >
      <header className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-light text-2xl text-primary">
          <IconoArmado icono={armado.icono} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h3 id={`armado-${armado.id}-titulo`} className="text-lg font-bold text-ink">
              {armado.nombre}
            </h3>
            {enOferta > 0 && <EtiquetaOfertas cantidad={enOferta} />}
          </div>
          <p className="text-sm text-muted">{armado.descripcion}</p>
        </div>
      </header>

      {conProblemas.length > 0 && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true">
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
          <p>
            <span className="font-semibold">{t("guia.armados.avisoTitulo", { count: conProblemas.length })}</span>{" "}
            {t("guia.armados.avisoTexto")}
          </p>
        </div>
      )}

      <ul className="mt-4 divide-y divide-line text-sm">
        {armado.componentes.map((c) => (
          <FilaComponente key={c.producto.id} componente={c} />
        ))}
      </ul>

      <div className="mt-auto pt-4">
        <p className="flex items-center gap-1.5 rounded-lg bg-surface-alt px-3 py-2 text-xs text-muted">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-accent" aria-hidden="true">
            <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
          </svg>
          {t("guia.armados.potencia", { consumo: armado.potencia.consumo, recomendada: armado.potencia.recomendada })}
        </p>
        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
          <span className="font-semibold text-ink">{t("guia.armados.total")}</span>
          <Precio
            precio={armado.total}
            precioFinal={armado.totalFinal}
            oferta={hayOferta ? { precioOriginal: armado.totalSinOferta, precioFinalOriginal: armado.totalFinalSinOferta } : null}
            etiquetaIva
            className="text-right text-xl font-bold text-primary"
          />
        </div>
        {hayOferta && <p className="mt-1 text-right text-xs font-semibold text-emerald-700">{t("guia.armados.conOfertas")}</p>}

        <button
          type="button"
          onClick={onUsar}
          className="mt-4 w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          {conProblemas.length > 0 ? t("guia.armados.usarYReemplazar") : t("guia.armados.usar")}
        </button>
        <p className="mt-2 text-center text-xs text-muted">
          {conProblemas.length > 0 ? t("guia.armados.usarAyudaReemplazo") : t("guia.armados.usarAyuda")}
        </p>
      </div>
    </article>
  );
}

function FilaComponente({ componente: c }: { componente: ComponenteRecomendado }) {
  const { t } = useTranslation();
  const textos = useTextosArmador();
  const ok = c.estado === "OK";

  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-white">
          {c.producto.imagenUrl && (
            <img src={c.producto.imagenUrl} alt="" loading="lazy" className={`h-full w-full object-contain p-0.5 ${ok ? "" : "opacity-40 grayscale"}`} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">{textos.tipo(c.producto.paso)}</p>
          <p className={`truncate ${ok ? "text-ink" : "text-muted line-through"}`} title={c.producto.nombre}>
            {c.cantidad > 1 && `${c.cantidad} × `}
            {c.producto.nombre}
          </p>
          {ok && c.producto.oferta && <BadgeOferta porcentaje={c.producto.oferta.porcentaje} className="mt-0.5" />}
          {!ok && <p className="text-xs font-semibold text-primary">{t(`guia.armados.estado.${c.estado}`)}</p>}
        </div>
        <Precio
          precio={c.producto.precio * c.cantidad}
          precioFinal={c.producto.precioFinal * c.cantidad}
          oferta={ok ? ofertaPorCantidad(c.producto.oferta, c.cantidad) : null}
          className={`shrink-0 text-right ${!ok ? "text-muted" : c.producto.oferta ? "font-semibold text-primary" : "text-ink"}`}
        />
      </div>
      {!ok && (
        <p className="mt-1 ml-13 rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-900">
          {c.reemplazo ? (
            <>
              {t("guia.armados.reemplazo")} <span className="font-semibold">{c.reemplazo.nombre}</span> ·{" "}
              <Precio precio={c.reemplazo.precio * c.cantidad} precioFinal={c.reemplazo.precioFinal * c.cantidad} />
            </>
          ) : (
            t("guia.armados.sinReemplazo")
          )}
        </p>
      )}
    </li>
  );
}
