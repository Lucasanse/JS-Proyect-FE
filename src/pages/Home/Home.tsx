import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProductoCard from "../../components/ProductoCard/ProductoCard";
import Carrusel from "../../components/Carrusel/Carrusel";
import {
  obtenerDestacados,
  obtenerPaginaProductos,
  type ProductoResumen,
} from "../../services/productos";
import { obtenerCarrusel, type Slide } from "../../services/carrusel";
import { useVersionCatalogo } from "../../services/catalogoEventos";
import { useSession } from "../../services/auth-client";
import { useFavoritos } from "../../hooks/useFavoritos";
import bannerArmarPc from "../../assets/banner-armar-pc.jpg";

const CANTIDAD_OFERTAS = 10;
const CANTIDAD_NUEVOS = 10;

// Usamos las claves del JSON para que se traduzcan dinámicamente al renderizar
const SERVICIOS = [
  {
    icono: "🖥️",
    tituloKey: "home.servicios.armadoTitulo",
    textoKey: "home.servicios.armadoTexto",
    to: "/armar-pc",
  },
  {
    icono: "🔧",
    tituloKey: "home.servicios.tecnicoTitulo",
    textoKey: "home.servicios.tecnicoTexto",
    to: "/servicio-tecnico",
  },
] as const;

// Inicio: carrusel de imágenes (lo carga el admin) y debajo ofertas, destacados, el banner del armador y nuevos ingresos.
export default function Home() {
  const { i18n } = useTranslation();
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [ofertas, setOfertas] = useState<ProductoResumen[]>([]);
  const [nuevos, setNuevos] = useState<ProductoResumen[]>([]);
  const [destacados, setDestacados] = useState<ProductoResumen[]>([]);
  // Cambia cuando el admin modifica productos: se vuelven a pedir sin recargar la página
  const versionCatalogo = useVersionCatalogo();
  const { data: session } = useSession();
  const favoritos = useFavoritos(session?.user?.id);

  useEffect(() => {
    const controller = new AbortController();
    obtenerCarrusel(controller.signal)
      .then(setSlides)
      .catch(() => !controller.signal.aborted && setSlides([]));
    return () => controller.abort();
  }, [versionCatalogo]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // Si alguna sección falla, simplemente no se muestra
    obtenerPaginaProductos(1, signal, { oferta: "true", conStock: "true" })
      .then((b) => setOfertas(b.data.slice(0, CANTIDAD_OFERTAS)))
      .catch(() => {});
    obtenerPaginaProductos(1, signal, { nuevo: "true", orden: "nuevos", conStock: "true" })
      .then((b) => setNuevos(b.data.slice(0, CANTIDAD_NUEVOS)))
      .catch(() => {});
    obtenerDestacados(signal)
      .then(setDestacados)
      .catch(() => {});
    return () => controller.abort();
  }, [i18n.resolvedLanguage, versionCatalogo]); // <-- Se vuelve a pedir cuando cambia el idioma o el catálogo

  return (
    <>
      {/* Mientras carga se reserva el lugar; sin imágenes cargadas se ve la portada de siempre */}
      {slides === null ? (
        <div className="aspect-[16/9] w-full animate-pulse bg-dark sm:aspect-[16/6] lg:aspect-[16/5]" />
      ) : slides.length > 0 ? (
        <Carrusel slides={slides} />
      ) : (
        <PortadaPorDefecto />
      )}

      <SeccionProductos tituloKey="home.ofertas" verTodosTo="/productos?oferta=true" productos={ofertas} favoritos={favoritos} />
      <SeccionProductos tituloKey="home.destacados" productos={destacados} favoritos={favoritos} />
      <BannerGamer />
      <SeccionProductos tituloKey="home.nuevosIngresos" verTodosTo="/productos?nuevo=true" productos={nuevos} favoritos={favoritos} />
    </>
  );
}

function SeccionProductos({
  tituloKey,
  verTodosTo,
  productos,
  favoritos: { idsFavoritos, toggleFavorito },
}: {
  tituloKey: string;
  verTodosTo?: string;
  productos: ProductoResumen[];
  favoritos: ReturnType<typeof useFavoritos>;
}) {
  const { t } = useTranslation();
  if (productos.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold text-primary">{t(tituloKey)}</h2>
        {verTodosTo && (
          <Link to={verTodosTo} className="text-sm font-semibold whitespace-nowrap text-secondary-dark hover:text-primary">
            {t("home.verTodos")}
          </Link>
        )}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {productos.map((p) => (
          <ProductoCard
            key={p.id}
            producto={p}
            esFavorito={idsFavoritos.has(p.id)}
            onToggleFavorito={toggleFavorito}
          />
        ))}
      </div>
    </section>
  );
}

// "Potenciá tu lado gamer": banda gris con una imagen que lleva al armador de PC
function BannerGamer() {
  const { t } = useTranslation();
  return (
    <section className="mt-4 bg-surface-alt py-12 sm:py-16">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-primary uppercase sm:text-3xl">
          {t("home.gamer.titulo")}
        </h2>
        <Link
          to="/armar-pc"
          className="group relative mx-auto mt-8 block aspect-[16/9] max-w-4xl overflow-hidden rounded-2xl shadow-lg sm:mt-10 sm:aspect-[2/1]"
        >
          <img
            src={bannerArmarPc}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
          />
          {/* Velo con los colores de JS para que el texto se lea sobre la foto */}
          <div className="absolute inset-0 bg-gradient-to-t from-dark/90 via-dark/55 to-primary-dark/40" />
          <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-white">
            <span className="text-xs font-bold tracking-[0.2em] text-accent uppercase sm:text-sm">
              {t("home.gamer.etiqueta")}
            </span>
            <span className="mt-2 text-3xl leading-tight font-extrabold drop-shadow sm:text-5xl">
              {t("home.gamer.texto")}
            </span>
            <span className="mt-3 max-w-lg text-sm text-white/85 sm:text-base">{t("home.gamer.descripcion")}</span>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-sm font-semibold text-ink shadow-lg transition-colors group-hover:bg-primary-light sm:mt-6">
              {t("home.gamer.boton")}
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white transition-transform group-hover:translate-x-0.5" aria-hidden="true">
                ›
              </span>
            </span>
          </div>
        </Link>
        {/* Para quien no sabe de hardware: la guía explica cada componente y ofrece armados recomendados */}
        <p className="mt-5 text-center text-sm text-muted sm:text-base">
          {t("home.gamer.guiaPregunta")}{" "}
          <Link to="/armar-pc/recomendados" className="font-semibold text-primary hover:underline">
            {t("home.gamer.guiaLink")} →
          </Link>
        </p>
      </div>
    </section>
  );
}

// Portada que se muestra si el admin no cargó ninguna imagen en el carrusel
function PortadaPorDefecto() {
  const { t } = useTranslation();
  return (
    <section className="relative overflow-hidden bg-dark text-white">
      {/* Decoración de fondo */}
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-secondary-dark/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-14 lg:px-8">
        <div>
          <h1 className="text-3xl leading-tight font-extrabold text-white sm:text-4xl lg:text-5xl">
            {t("home.heroTitulo")} <span className="text-accent">{t("home.heroTituloDestacado")}</span>
          </h1>
          <p className="mt-3 max-w-lg text-base text-secondary">{t("home.heroDescripcion")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/productos"
              className="rounded-lg bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark"
            >
              {t("home.verProductos")}
            </Link>
          </div>
        </div>

        {/* Servicios */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SERVICIOS.map((b) => (
            <Link
              key={b.to}
              to={b.to}
              className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:-translate-y-1 hover:border-primary/60"
            >
              <span className="text-2xl" aria-hidden="true">
                {b.icono}
              </span>
              <h3 className="mt-2 font-semibold text-white">{t(b.tituloKey)}</h3>
              <p className="mt-1 text-sm text-secondary/80">{t(b.textoKey)}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-accent">{t("home.verMas")}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
