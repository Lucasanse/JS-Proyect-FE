import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

// /armar-pc/guia: explica con palabras simples qué hace cada componente y qué es la compatibilidad.
// Se llega desde los armados recomendados (/armar-pc/recomendados) y vuelve a ellos.

// Las partes de una PC, en el orden en que conviene entenderlas. Los textos están en guia.partes.<clave>
const PARTES: { clave: string; icono: ReactNode }[] = [
  {
    clave: "CPU",
    icono: (
      <>
        <rect x="6" y="6" width="12" height="12" rx="1.5" />
        <rect x="9.5" y="9.5" width="5" height="5" />
        <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
      </>
    ),
  },
  {
    clave: "Motherboard",
    icono: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <rect x="7" y="7" width="5" height="5" />
        <path d="M15 7h2M15 10h2M7 16h10" />
      </>
    ),
  },
  {
    clave: "RAM",
    icono: (
      <>
        <rect x="2" y="7" width="20" height="9" rx="1" />
        <path d="M6 10v3M10 10v3M14 10v3M18 10v3M5 16v2M19 16v2" />
      </>
    ),
  },
  {
    clave: "GPU",
    icono: (
      <>
        <rect x="2" y="6" width="20" height="11" rx="2" />
        <circle cx="9" cy="11.5" r="3" />
        <circle cx="16.5" cy="11.5" r="2" />
        <path d="M5 17v2" />
      </>
    ),
  },
  {
    clave: "Almacenamiento",
    icono: (
      <>
        <ellipse cx="12" cy="6" rx="8" ry="3" />
        <path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      </>
    ),
  },
  {
    clave: "Fuente",
    icono: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="m12.5 7-3 5h4l-2 5" />
      </>
    ),
  },
  {
    clave: "Gabinete",
    icono: (
      <>
        <rect x="6" y="2" width="12" height="20" rx="2" />
        <path d="M9 6h6M9 9h6" />
        <circle cx="12" cy="16" r="2" />
      </>
    ),
  },
  {
    clave: "Refrigeracion",
    icono: (
      <>
        <circle cx="12" cy="12" r="2" />
        <path d="M12 10c0-4 1-7 4-7 2 0 3 2 2 4l-4 3M14 12c4 0 7 1 7 4 0 2-2 3-4 2l-3-4M12 14c0 4-1 7-4 7-2 0-3-2-2-4l4-3M10 12c-4 0-7-1-7-4 0-2 2-3 4-2l3 4" />
      </>
    ),
  },
];

// Las reglas de compatibilidad que se explican (textos en guia.compatibilidad.reglas.<clave>)
const REGLAS = ["socket", "memoria", "fuente", "tamano"] as const;

function Icono({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {children}
    </svg>
  );
}

export default function Guia() {
  const { t } = useTranslation();

  return (
    <div className="w-full flex-1 bg-surface-alt">
      {/* Encabezado */}
      <section className="bg-dark text-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <Link to="/armar-pc/recomendados" className="text-sm font-semibold text-accent hover:underline">
            ← {t("guia.volverArmados")}
          </Link>
          {/* text-white explícito: el h1 global trae su propio color */}
          <h1 className="mt-3 text-3xl leading-tight font-extrabold text-white sm:text-4xl">{t("guia.titulo")}</h1>
          <p className="mt-3 max-w-2xl text-white/85">{t("guia.intro")}</p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* 1. Qué hace cada componente */}
        <section aria-labelledby="partes-titulo">
          <h2 id="partes-titulo" className="text-2xl font-bold text-ink">
            {t("guia.partesTitulo")}
          </h2>
          <p className="mt-1 max-w-3xl text-muted">{t("guia.partesIntro")}</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PARTES.map((parte) => (
              <li key={parte.clave} className="flex flex-col rounded-xl border border-line bg-surface p-4 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-dark">
                  <Icono className="h-6 w-6">{parte.icono}</Icono>
                </span>
                <h3 className="mt-3 font-bold text-ink">{t(`guia.partes.${parte.clave}.nombre`)}</h3>
                <p className="mt-0.5 text-xs font-semibold text-primary">{t(`guia.partes.${parte.clave}.comparacion`)}</p>
                <p className="mt-2 text-sm text-ink/80">{t(`guia.partes.${parte.clave}.que`)}</p>
                <p className="mt-auto pt-3 text-sm text-muted">
                  <span className="font-semibold text-ink">{t("guia.cuantoNecesito")}</span> {t(`guia.partes.${parte.clave}.cuanto`)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Compatibilidad */}
        <section aria-labelledby="compat-titulo" className="mt-12 rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <h2 id="compat-titulo" className="text-2xl font-bold text-ink">
            {t("guia.compatibilidad.titulo")}
          </h2>
          <p className="mt-1 max-w-3xl text-muted">{t("guia.compatibilidad.intro")}</p>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {REGLAS.map((regla) => (
              <li key={regla} className="rounded-xl bg-surface-alt p-4">
                <h3 className="font-semibold text-ink">{t(`guia.compatibilidad.reglas.${regla}.titulo`)}</h3>
                <p className="mt-1 text-sm text-muted">{t(`guia.compatibilidad.reglas.${regla}.texto`)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            <span>
              <span className="font-semibold">{t("guia.compatibilidad.tranquiloTitulo")}</span> {t("guia.compatibilidad.tranquiloTexto")}
            </span>
          </p>
        </section>

        {/* Siguiente paso: elegir un armado o ir al armador */}
        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary-light p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-ink">{t("guia.siguienteTitulo")}</h2>
            <p className="text-sm text-muted">{t("guia.siguienteTexto")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/armar-pc/recomendados" className="rounded-lg bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">
              {t("guia.verArmados")}
            </Link>
            <Link to="/armar-pc" className="rounded-lg border border-primary px-5 py-2.5 font-semibold text-primary hover:bg-surface">
              {t("guia.irAlArmador")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
