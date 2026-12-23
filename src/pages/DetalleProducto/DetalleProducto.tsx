// src/pages/Detalles.tsx
import Precio from "../../components/Precio/Precio";
import BadgeOferta from "../../components/Precio/BadgeOferta";
import BadgeNuevo from "../../components/Precio/BadgeNuevo";
import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../services/auth-client";
import { useCarrito } from "../../components/CarritoProvider/carritoContext";
import {
  obtenerProductoPorId,
  type ProductoDetalle,
} from "../../services/productoDetalle.ts";
import { useVersionCatalogo } from "../../services/catalogoEventos";
import { ContenedorCompraUnidad } from "../../components/Comprar/ComprarUnidad.tsx";
import { useFavoritos } from "../../hooks/useFavoritos.ts";
import { ImagenAmpliable } from "../../components/ImagenProducto/ImagenAmpliable";

export default function Detalles() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || "es").slice(0, 2);

  const [producto, setProducto] = useState<ProductoDetalle | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState<number>(1);
  const [agregando, setAgregando] = useState(false);
  const [errorCarrito, setErrorCarrito] = useState("");
  const navigate = useNavigate();
  const { data: session } = useSession();
  const { agregar, cantidadEnCarrito } = useCarrito();
  // Cambia cuando el admin modifica productos: precio y stock se actualizan sin recargar
  const versionCatalogo = useVersionCatalogo();

  //Favoritos

  const { idsFavoritos, toggleFavorito } = useFavoritos(session?.user?.id);
  const esFavorito = idsFavoritos.has(Number(id));

  const handleToggleFavorito = () => {
    if (!session) {
      navigate("/login");
      return;
    }
    if (producto) toggleFavorito(producto.id);
  };
  function HeartIcon({ filled }: { filled: boolean }) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.7 7.9 3.9 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.4 0 5.6 3.4 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
      </svg>
    );
  }
  <button
    type="button"
    aria-label={
      esFavorito ? t("card.quitarFavoritos") : t("card.agregarFavoritos")
    }
    aria-pressed={esFavorito}
    onClick={handleToggleFavorito}
    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm transition-colors hover:border-indigo-300 ${
      esFavorito ? "text-primary" : "text-muted hover:text-primary"
    }`}
  >
    <HeartIcon filled={esFavorito} />
  </button>;

  const handleAgregar = async () => {
    if (!producto) return;
    if (!session) {
      navigate("/login");
      return;
    }
    setErrorCarrito("");
    setAgregando(true);
    try {
      await agregar(producto.id, cantidad);
      setCantidad(1);
    } catch (e) {
      setErrorCarrito(
        e instanceof Error ? e.message : t("detalle.errorAgregar"),
      );
    } finally {
      setAgregando(false);
    }
  };
  //Comparador

  const handleComparar = (e: React.MouseEvent) => {
    // Evita que el click se propague al contenedor padre (por si la tarjeta entera es un link)
    e.preventDefault();
    e.stopPropagation();

    // Redirige al comparador con el ID en los query params
    navigate(`/comparador?ids=${id}`);
  };
  useEffect(() => {
    const idNumero = Number(id);
    if (!id || isNaN(idNumero) || idNumero <= 0) {
      setError(t("detalle.idInvalido"));
      setCargando(false);
      return;
    }

    const controller = new AbortController();
    setCargando(true);
    setError(null);

    obtenerProductoPorId(idNumero, controller.signal)
      .then((data) => {
        setProducto(data);
        setCantidad(1);
        setCargando(false);
      })
      .catch((err: Error) => {
        if (err.name === "AbortError") return;
        setError(err.message || t("detalle.errorCarga"));
        setCargando(false);
      });

    return () => controller.abort();
  }, [id, lang, t, versionCatalogo]);

  // CARGA (Skeleton animado)
  // Al refrescar el mismo producto (cambio de catálogo) se sigue mostrando el anterior
  if (cargando && producto?.id !== Number(id)) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10 animate-pulse">
        <div className="h-4 w-40 bg-slate-200 rounded mb-8"></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="lg:col-span-6 h-96 bg-slate-100 rounded-xl"></div>
          <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="h-6 w-32 bg-slate-200 rounded-full"></div>
              <div className="h-9 w-3/4 bg-slate-200 rounded"></div>
              <div className="h-10 w-44 bg-slate-200 rounded mt-4"></div>
              <div className="h-24 w-full bg-slate-100 rounded mt-6"></div>
            </div>
            <div className="h-12 w-full bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  // 404
  if (error || !producto) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
            !
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            {t("detalle.noEncontradoTitulo")}
          </h2>
          <p className="text-slate-500 mb-6">
            {error ?? t("detalle.noEncontradoTexto")}
          </p>
          <Link
            to="/productos"
            className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition"
          >
            {t("detalle.volverCatalogo")}
          </Link>
        </div>
      </div>
    );
  }

  const restante = Math.max(producto.stock - cantidadEnCarrito(producto.id), 0);
  const sinStock = !producto.disponible || restante === 0;
  // Mismo dato que usa el armador para exigir la GPU
  const necesitaGpu =
    producto.tipoComponente === "CPU" &&
    producto.atributos.some(
      (a) =>
        a.nombre === "Graficos integrados" &&
        a.valor.trim().toLowerCase() === "no",
    );

  // VISTA PRINCIPAL DEL PRODUCTO
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Breadcrumb / Navegación superior */}
      <nav className="flex items-center gap-2 text-sm text-slate-500 mb-6">
        <Link
          to="/productos"
          className="hover:text-indigo-600 transition font-medium"
        >
          {t("detalle.catalogo")}
        </Link>
        <span>/</span>
        <span className="text-slate-700 font-medium">
          {producto.categoria.nombre}
        </span>
        <span>/</span>
        <span className="text-slate-400 truncate max-w-xs">
          {producto.nombre}
        </span>
      </nav>

      {/* Tarjeta Principal: Imagen + Compra */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-sm">
        {/* Columna Izquierda: Imagen del Producto */}
        <div className="lg:col-span-6 flex aspect-square max-h-[32rem] w-full items-center justify-center bg-white rounded-xl p-6 border border-slate-100 relative">
          {producto.esComponentePC && (
            <span className="absolute top-4 left-4 bg-slate-900 text-white text-xs font-semibold px-3 py-1 rounded-full z-10 tracking-wide uppercase">
              {producto.tipoComponente}
            </span>
          )}

          <ImagenAmpliable
            src={producto.imagenUrl}
            alt={producto.nombre}
            className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        {/* Columna Derecha: Info Comercial y Acciones */}
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            {/* Categoría y Marca */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                {producto.marca}
              </span>
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                {producto.categoria.nombre}
              </span>

              {/* Nuevo Botón de Comparar */}
              <button
                onClick={handleComparar}
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all shadow-sm active:scale-95"
              >
                <img
                  src="/balanza.svg"
                  alt="Icono comparar"
                  className="w-4 h-4 opacity-70"
                />
                {t("detalle.comparar", "Comparar")}
              </button>
              <button
                type="button"
                aria-label={
                  esFavorito
                    ? t("card.quitarFavoritos")
                    : t("card.agregarFavoritos")
                }
                aria-pressed={esFavorito}
                onClick={handleToggleFavorito}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm transition-colors hover:border-indigo-300 ${
                  esFavorito ? "text-primary" : "text-muted hover:text-primary"
                }`}
              >
                <HeartIcon filled={esFavorito} />
              </button>
            </div>

            {/* Título */}
            {producto.nuevoIngreso && <BadgeNuevo className="mb-2 text-xs" />}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {producto.nombre}
            </h1>

            {/* Precio y Estado de Stock */}
            <div className="mt-5 pb-5 border-b border-slate-100 flex flex-wrap items-baseline justify-between gap-4">
              <div>
                {producto.oferta && (
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <BadgeOferta porcentaje={producto.oferta.porcentaje} className="text-xs" />
                    {producto.oferta.fin && (
                      <span className="text-xs font-medium text-muted">
                        {t("oferta.terminaEl", {
                          fecha: new Date(producto.oferta.fin).toLocaleDateString(i18n.resolvedLanguage || "es", {
                            day: "2-digit",
                            month: "2-digit",
                          }),
                        })}
                      </span>
                    )}
                  </div>
                )}
                <Precio
                  precio={producto.precio}
                  precioFinal={producto.precioFinal}
                  alicuota={producto.alicuotaIva}
                  oferta={producto.oferta}
                  etiquetaIva
                  className={`text-3xl sm:text-4xl font-black ${producto.oferta ? "text-primary" : "text-slate-900"}`}
                />
              </div>

              {producto.disponible ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  {t("detalle.stockDisponible", { count: producto.stock })}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  {t("detalle.agotado")}
                </span>
              )}
            </div>

            {/* Descripción */}
            <div className="mt-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                {t("detalle.descripcionTitulo")}
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                {producto.descripcion}
              </p>
            </div>

            {/* Procesador sin gráficos integrados: sin placa de video no da imagen */}
            {necesitaGpu && (
              <div
                role="note"
                className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              >
                <p className="font-semibold">
                  {t("detalle.necesitaGpuTitulo")}
                </p>
                <p className="mt-1">
                  {t("detalle.necesitaGpu")}{" "}
                  <Link
                    to="/armar-pc"
                    className="font-semibold underline hover:text-amber-700"
                  >
                    {t("detalle.armarPc")}
                  </Link>
                </p>
              </div>
            )}
          </div>

          {/* Controles de Compra */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Selector de Cantidad */}
              {!sinStock && (
                <div className="flex items-center justify-between border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 sm:w-36">
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:shadow-sm transition font-bold"
                  >
                    -
                  </button>
                  <span className="font-semibold text-slate-900 text-sm">
                    {cantidad}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCantidad((c) => Math.min(Math.max(restante, 1), c + 1))
                    }
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:shadow-sm transition font-bold"
                  >
                    +
                  </button>
                </div>
              )}

              {/* Botón Agregar al Carrito */}
              <button
                type="button"
                onClick={handleAgregar}
                disabled={sinStock || agregando}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-indigo-600 text-white py-3.5 px-6 rounded-xl font-semibold hover:bg-indigo-700 active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition shadow-sm"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                {sinStock
                  ? t("detalle.sinStock")
                  : agregando
                    ? t("detalle.agregando")
                    : t("detalle.agregarCarrito")}
              </button>
              {producto.stock > 0 && (
                <ContenedorCompraUnidad
                  idProducto={producto.id}
                  idUsuario={session?.user.id}
                  cantidad={cantidad}
                  totalVisto={producto.precioFinal * cantidad}
                />
              )}
            </div>
            {errorCarrito && (
              <p className="mt-2 text-sm text-red-600">{errorCarrito}</p>
            )}
          </div>
        </div>
      </div>

      {/* Sección Inferior: Ficha Técnica (Solo si esComponentePC === true) */}
      {producto.esComponentePC && (
        <div className="mt-8 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {t("detalle.especificacionesTitulo")}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {t("detalle.atributosPara")}{" "}
                <span className="font-semibold text-slate-700">
                  {producto.tipoComponente}
                </span>
              </p>
            </div>

            {/* Badge de Consumo Energético */}
            {producto.wattsRequeridos > 0 && (
              <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200/80 text-amber-900 px-4 py-2 rounded-xl text-sm font-semibold">
                <svg
                  className="w-4 h-4 text-amber-500 fill-current"
                  viewBox="0 0 20 20"
                >
                  <path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" />
                </svg>
                {t("detalle.consumoRequerido", {
                  watts: producto.wattsRequeridos,
                })}
              </div>
            )}
          </div>

          {producto.atributos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {producto.atributos.map((attr) => (
                <div
                  key={attr.nombre}
                  className="flex flex-col justify-between p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition"
                >
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {attr.nombre.replace(/_/g, " ")}
                  </span>
                  <span className="text-base font-bold text-slate-900 mt-1">
                    {attr.valor}{" "}
                    {attr.unidad && (
                      <span className="text-sm font-medium text-slate-500">
                        {attr.unidad}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">
              {t("detalle.sinAtributos")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
