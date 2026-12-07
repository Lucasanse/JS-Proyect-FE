import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Slide } from "../../services/carrusel";

const INTERVALO_MS = 6000;

// Carrusel de imágenes del inicio: avanza solo (se pausa con el mouse encima o con el foco adentro),
// con flechas, puntos y deslizamiento con el dedo en el celular.
export default function Carrusel({ slides }: { slides: Slide[] }) {
  const { t } = useTranslation();
  const [indice, setActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const inicioToque = useRef<number | null>(null);
  const total = slides.length;
  // Si el admin quitó imágenes, que el índice no quede afuera
  const actual = indice < total ? indice : 0;

  const ir = useCallback((i: number) => setActual(((i % total) + total) % total), [total]);

  useEffect(() => {
    if (pausado || total < 2) return;
    // Sin animaciones si el usuario lo pidió en el sistema
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActual((a) => (a + 1) % total), INTERVALO_MS);
    return () => clearInterval(timer);
  }, [pausado, total]);

  if (total === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("home.carrusel.titulo")}
      className="relative overflow-hidden bg-dark"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      onTouchStart={(e) => (inicioToque.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (inicioToque.current === null) return;
        const dx = e.changedTouches[0].clientX - inicioToque.current;
        if (Math.abs(dx) > 40) ir(actual + (dx < 0 ? 1 : -1));
        inicioToque.current = null;
      }}
    >
      <div
        className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${actual * 100}%)` }}
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={t("home.carrusel.slide", { actual: i + 1, total })}
            aria-hidden={i !== actual}
            className="relative aspect-[16/9] w-full shrink-0 sm:aspect-[16/6] lg:aspect-[16/5]"
          >
            <EnlaceSlide enlace={s.enlace} activo={i === actual}>
              <img
                src={s.imagenUrl}
                alt={s.titulo ?? ""}
                loading={i === 0 ? "eager" : "lazy"}
                className="absolute inset-0 h-full w-full object-cover"
              />
              {(s.titulo || s.subtitulo) && (
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent">
                  <div className="mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-6 sm:px-10 lg:px-12">
                    <div className="max-w-[70%] sm:max-w-xl">
                      {s.titulo && (
                        <h2 className="text-xl leading-tight font-extrabold text-white drop-shadow sm:text-4xl lg:text-5xl">
                          {s.titulo}
                        </h2>
                      )}
                      {s.subtitulo && (
                        <p className="mt-2 text-sm text-white/90 drop-shadow sm:mt-3 sm:text-lg">{s.subtitulo}</p>
                      )}
                      {s.enlace && (
                        <span className="mt-3 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-black/20 sm:mt-5 sm:px-5 sm:py-2.5">
                          {t("home.carrusel.verMas")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </EnlaceSlide>
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={() => ir(actual - 1)}
            aria-label={t("home.carrusel.anterior")}
            className="absolute top-1/2 left-2 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-2xl text-white backdrop-blur-sm transition hover:bg-black/60 sm:flex"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => ir(actual + 1)}
            aria-label={t("home.carrusel.siguiente")}
            className="absolute top-1/2 right-2 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-2xl text-white backdrop-blur-sm transition hover:bg-black/60 sm:flex"
          >
            ›
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => ir(i)}
                aria-label={t("home.carrusel.irA", { numero: i + 1 })}
                aria-current={i === actual}
                className={`h-2.5 cursor-pointer rounded-full transition-all ${i === actual ? "w-7 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// Rutas internas con Link (sin recargar); URLs externas en otra pestaña
function EnlaceSlide({ enlace, activo, children }: { enlace: string | null; activo: boolean; children: ReactNode }) {
  const clase = "absolute inset-0 block";
  if (!enlace) return <div className={clase}>{children}</div>;
  if (enlace.startsWith("/")) {
    return (
      <Link to={enlace} tabIndex={activo ? 0 : -1} className={clase}>
        {children}
      </Link>
    );
  }
  return (
    <a href={enlace} target="_blank" rel="noopener noreferrer" tabIndex={activo ? 0 : -1} className={clase}>
      {children}
    </a>
  );
}
