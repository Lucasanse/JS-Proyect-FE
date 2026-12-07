import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProductoCard from "../../components/ProductoCard/ProductoCard";
import {
  obtenerPaginaProductos,
  type FiltrosProductos,
  type ProductoResumen,
} from "../../services/productos";
import SearchBar from "../../components/Searchbar/Searchbar";
import { useVersionCatalogo } from "../../services/catalogoEventos";
import { useFavoritos } from "../../hooks/useFavoritos";
import { useSession } from "../../services/auth-client";

export default function Productos() {
  const { t } = useTranslation();
  // Los filtros viven en la URL (?q=...&marca=...), así se pueden compartir o recargar la página
  const [searchParams, setSearchParams] = useSearchParams();
  const filtros: FiltrosProductos = Object.fromEntries(searchParams);
  // "En stock" está activado por defecto: solo se apaga con ?conStock=false
  const { conStock, ...resto } = filtros;
  const filtrosApi: FiltrosProductos = conStock === "false" ? resto : { ...resto, conStock: "true" };
  const { data: session } = useSession();
  const { idsFavoritos, toggleFavorito } = useFavoritos(session?.user?.id);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SearchBar
        filtros={filtros}
        onChange={(nuevos) => setSearchParams(nuevos as Record<string, string>)}
      />
      <h1 className="mt-8 text-3xl font-bold text-primary">
        {t("productos.titulo")}
      </h1>

      {/* La key hace que la lista arranque de cero (página 1) cada vez que cambian los filtros */}
      <ListaProductos
        key={searchParams.toString()}
        filtros={filtrosApi}
        favoritos={idsFavoritos}
        onToggleFavorito={toggleFavorito}
      />
    </section>
  );
}

interface ListaProps {
  filtros: FiltrosProductos;
  favoritos: Set<number>;
  onToggleFavorito: (id: number) => void;
}

// Lista con scroll infinito para un conjunto de filtros fijo
function ListaProductos({ filtros, favoritos, onToggleFavorito }: ListaProps) {
  const { t } = useTranslation();
  // Ref para que cambiar de idioma no vuelva a disparar el pedido de productos
  const tRef = useRef(t);
  tRef.current = t;
  const [productos, setProductos] = useState<ProductoResumen[]>([]);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Elemento al final de la lista: cuando entra en pantalla se pide la página siguiente
  const finDeLista = useRef<HTMLDivElement>(null);
  // Los filtros no cambian durante la vida de este componente (por la key), así que alcanza con guardarlos una vez
  const [filtrosIniciales] = useState(filtros);
  // Cambia cuando el admin modifica productos (precio, stock, alta, baja...)
  const versionCatalogo = useVersionCatalogo();
  const [versionInicial] = useState(versionCatalogo);

  useEffect(() => {
    const controller = new AbortController();
    obtenerPaginaProductos(pagina, controller.signal, filtrosIniciales)
      .then((body) => {
        // Se filtran repetidos por si un refresco del catálogo movió productos entre páginas
        setProductos((prev) => {
          const ids = new Set(prev.map((p) => p.id));
          return [...prev, ...body.data.filter((p) => !ids.has(p.id))];
        });
        setHayMas(body.paginacion.hasNext);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          e instanceof Error ? e.message : tRef.current("productos.errorCarga"),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });
    return () => controller.abort();
  }, [pagina, filtrosIniciales]);

  // Vuelve a pedir las páginas ya cargadas y las reemplaza, sin perder el scroll
  const refrescar = useEffectEvent((signal: AbortSignal) => {
    const paginas = Array.from({ length: pagina }, (_, i) => i + 1);
    Promise.all(
      paginas.map((p) => obtenerPaginaProductos(p, signal, filtrosIniciales)),
    )
      .then((respuestas) => {
        setProductos(respuestas.flatMap((r) => r.data));
        setHayMas(respuestas[respuestas.length - 1].paginacion.hasNext);
      })
      .catch(() => {}); // si falla, se sigue mostrando lo que ya estaba
  });

  useEffect(() => {
    if (versionCatalogo === versionInicial) return;
    const controller = new AbortController();
    refrescar(controller.signal);
    return () => controller.abort();
  }, [versionCatalogo, versionInicial]);

  useEffect(() => {
    const el = finDeLista.current;
    if (!el || cargando || !hayMas || error) return;

    const observer = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return;
        observer.disconnect();
        setCargando(true);
        setPagina((p) => p + 1);
      },
      { rootMargin: "300px" }, // empieza a cargar un poco antes de llegar al final
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [cargando, hayMas, error]);

  const hayFiltros = Object.keys(filtros).length > 0;

  return (
    <>
      {!cargando && !error && productos.length === 0 && (
        <p className="mt-6 text-muted">
          {hayFiltros
            ? t("productos.sinResultadosFiltros")
            : t("productos.sinProductos")}
        </p>
      )}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {productos.map((p) => (
          <ProductoCard
            key={p.id}
            producto={p}
            esFavorito={favoritos.has(p.id)}
            onToggleFavorito={onToggleFavorito}
          />
        ))}
      </div>

      <div ref={finDeLista} />
      {cargando && (
        <p className="mt-6 text-center text-muted">{t("productos.cargando")}</p>
      )}
      {error && <p className="mt-6 text-center text-primary">{error}</p>}
    </>
  );
}
