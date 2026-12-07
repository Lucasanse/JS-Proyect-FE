import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import IconoArmado from "../../components/IconoArmado/IconoArmado";
import ErrorCarga from "../../components/ServicioTecnico/ErrorCarga";
import { useToast } from "../../components/Toast/toastContext";
import { obtenerRecomendados, type ArmadoRecomendado } from "../../services/armador";
import { cargarEnArmador, componentesParaArmador, leerPerifericos, leerSeleccion } from "./armadoPestana";
import TarjetaRecomendado from "./TarjetaRecomendado";

// /armar-pc/recomendados: "¿No sabés por dónde empezar?". Armados listos (los carga el admin)
// según para qué se va a usar la PC, que se pasan al armador con un clic para comprarlos o
// cambiar piezas. Para quien quiere entender las piezas, un botón lleva a la guía (/armar-pc/guia).
export default function ArmadosRecomendados() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { mostrarToast } = useToast();
  const [armados, setArmados] = useState<ArmadoRecomendado[] | null>(null);
  const [error, setError] = useState("");
  const [reintento, setReintento] = useState(0);
  const [elegido, setElegido] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    obtenerRecomendados(controller.signal)
      .then((data) => {
        setArmados(data);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : t("guia.armados.error"));
      });
    return () => controller.abort();
  }, [reintento, i18n.resolvedLanguage, t]);

  const elegir = (id: number) => {
    setElegido(id);
    document.getElementById(`armado-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const usar = (armado: ArmadoRecomendado) => {
    // Si ya había un armado en curso, se avisa antes de reemplazarlo
    const hayArmado = Object.keys(leerSeleccion()).length + leerPerifericos().length > 0;
    if (hayArmado && !window.confirm(t("guia.armados.confirmarReemplazar"))) return;

    const { elegidos, reemplazados, quitados } = componentesParaArmador(armado.componentes);
    cargarEnArmador(elegidos);
    if (reemplazados > 0) mostrarToast(t("guia.armados.toastReemplazados", { count: reemplazados }), "info");
    if (quitados > 0) mostrarToast(t("guia.armados.toastQuitados", { count: quitados }), "info");
    if (reemplazados + quitados === 0) mostrarToast(t("guia.armados.toastCargado", { nombre: armado.nombre }), "exito");
    navigate("/armar-pc");
  };

  return (
    <div className="w-full flex-1 bg-surface-alt">
      {/* Encabezado */}
      <section className="bg-dark text-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <Link to="/armar-pc" className="text-sm font-semibold text-accent hover:underline">
            ← {t("guia.volverArmador")}
          </Link>
          {/* text-white explícito: el h1 global trae su propio color */}
          <h1 className="mt-3 text-3xl leading-tight font-extrabold text-white sm:text-4xl">{t("guia.armadosTitulo")}</h1>
          <p className="mt-3 max-w-2xl text-white/85">{t("guia.armadosIntro")}</p>
          <Link
            to="/armar-pc/guia"
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-2.5 font-semibold text-white transition hover:border-white/60 hover:bg-white/5"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-sm font-bold text-dark" aria-hidden="true">
              ?
            </span>
            {t("guia.irGuia")}
          </Link>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section aria-labelledby="para-que-titulo">
          <h2 id="para-que-titulo" className="text-2xl font-bold text-ink">
            {t("guia.pregunta")}
          </h2>
          <p className="mt-1 max-w-3xl text-muted">{t("guia.preguntaAyuda")}</p>

          {error ? (
            <ErrorCarga mensaje={error} onReintentar={() => setReintento((r) => r + 1)} />
          ) : !armados ? (
            <Esqueleto />
          ) : armados.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-line bg-surface px-4 py-12 text-center">
              <p className="text-muted">{t("guia.armados.vacio")}</p>
              <Link to="/armar-pc" className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark">
                {t("guia.irAlArmador")}
              </Link>
            </div>
          ) : (
            <>
              <ul className="mt-5 flex flex-wrap gap-2" aria-label={t("guia.pregunta")}>
                {armados.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => elegir(a.id)}
                      aria-pressed={elegido === a.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                        elegido === a.id
                          ? "border-primary bg-primary text-white"
                          : "border-line bg-surface text-ink hover:border-primary hover:text-primary"
                      }`}
                    >
                      <span className="text-lg">
                        <IconoArmado icono={a.icono} />
                      </span>
                      {a.nombre}
                      {a.componentes.some((c) => c.producto.oferta) && (
                        <span
                          title={t("guia.armados.chipOferta")}
                          className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold ${
                            elegido === a.id ? "bg-white text-primary" : "bg-primary text-white"
                          }`}
                        >
                          %<span className="sr-only"> {t("guia.armados.chipOferta")}</span>
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>

              <ul className="mt-6 grid gap-5 lg:grid-cols-2">
                {armados.map((a) => (
                  // min-w-0: sin esto los nombres largos (truncados) ensanchan la columna en mobile
                  <li key={a.id} className="min-w-0">
                    <TarjetaRecomendado armado={a} resaltado={elegido === a.id} onUsar={() => usar(a)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Para quien prefiere elegir todo */}
        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary-light p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-ink">{t("guia.finalTitulo")}</h2>
            <p className="text-sm text-muted">{t("guia.finalTexto")}</p>
          </div>
          <Link to="/armar-pc" className="shrink-0 rounded-lg bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">
            {t("guia.irAlArmador")}
          </Link>
        </section>
      </div>
    </div>
  );
}

function Esqueleto() {
  return (
    <ul className="mt-6 grid gap-5 lg:grid-cols-2" aria-hidden>
      {[0, 1].map((i) => (
        <li key={i} className="h-96 animate-pulse rounded-2xl bg-surface" />
      ))}
    </ul>
  );
}
