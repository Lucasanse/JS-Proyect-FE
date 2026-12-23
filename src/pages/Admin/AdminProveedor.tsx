import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { obtenerCategorias, type Categoria, type Paginado } from "../../services/productos";
import {
  MAX_SELECCION,
  listarProductosProveedor,
  obtenerFiltrosProveedor,
  type FiltroPublicado,
  type ProductoProveedor,
  type ResultadoImportar,
} from "../../services/adminProveedor";
import { cambiarEstadoProducto } from "../../services/adminProductos";
import { notificarCambioCatalogo } from "../../services/catalogoEventos";
import { formatearArs, formatearUsd } from "../../services/moneda";
import { useToast } from "../../components/Toast/toastContext";
import { useSincronizacionElit } from "../../hooks/useSincronizacionElit";
import BotonActualizarElit from "./BotonActualizarElit";
import { ImagenProducto } from "../../components/ImagenProducto/ImagenProducto";
import PublicarProveedorModal from "./PublicarProveedorModal";
import PrecioProveedorModal from "./PrecioProveedorModal";
import ComponenteProveedorModal from "./ComponenteProveedorModal";

const ESTADOS: FiltroPublicado[] = ["todos", "sin_publicar", "publicados"];

type ModalAbierto =
  | { tipo: "publicar"; productos: ProductoProveedor[] }
  | { tipo: "precio"; producto: ProductoProveedor }
  | { tipo: "componente"; producto: ProductoProveedor }
  | null;

const claseSelect =
  "min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-ink outline-none focus:border-primary md:max-w-52";
const claseBotonPagina =
  "cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-40";

// Catálogo del mayorista Elit: ver costos y stock, elegir qué vender y a qué precio
export default function AdminProveedor() {
  const { t, i18n } = useTranslation();
  const { mostrarToast } = useToast();

  // Los filtros viven en la URL, como en AdminProductos
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const categoria = searchParams.get("categoria") ?? "";
  const marca = searchParams.get("marca") ?? "";
  const estado = (searchParams.get("estado") as FiltroPublicado | null) ?? "todos";
  const conStock = searchParams.get("conStock") === "true";
  const page = Number(searchParams.get("page")) || 1;

  const [busqueda, setBusqueda] = useState(q);
  const [datos, setDatos] = useState<Paginado<ProductoProveedor> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const pedido = JSON.stringify([q, categoria, marca, estado, conStock, page, recarga]);
  const [pedidoRespondido, setPedidoRespondido] = useState<string | null>(null);
  const cargando = pedidoRespondido !== pedido;

  const [filtros, setFiltros] = useState<{ categorias: string[]; marcas: string[] }>({ categorias: [], marcas: [] });
  const [categoriasTienda, setCategoriasTienda] = useState<Categoria[]>([]);
  const [cambiandoEstado, setCambiandoEstado] = useState<number | null>(null);
  // La selección se mantiene al cambiar de página o de filtros
  const [seleccion, setSeleccion] = useState<Map<number, ProductoProveedor>>(new Map());
  const [modal, setModal] = useState<ModalAbierto>(null);

  const recargar = () => setRecarga((r) => r + 1);
  const { estado: sincronizacion, sincronizar } = useSincronizacionElit(recargar);

  const cambiarFiltros = (nuevos: Record<string, string>) => {
    const params = new URLSearchParams(searchParams);
    for (const [clave, valor] of Object.entries(nuevos)) {
      if (valor) params.set(clave, valor);
      else params.delete(clave);
    }
    if (!("page" in nuevos)) params.delete("page");
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    if (busqueda.trim() === q) return;
    const timer = setTimeout(() => cambiarFiltros({ q: busqueda.trim() }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  useEffect(() => {
    const controller = new AbortController();
    obtenerCategorias(controller.signal)
      .then(setCategoriasTienda)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    obtenerFiltrosProveedor(controller.signal)
      .then(setFiltros)
      .catch(() => {});
    return () => controller.abort();
  }, [recarga]);

  useEffect(() => {
    const controller = new AbortController();
    listarProductosProveedor({ q, categoria, marca, estado, conStock, page }, controller.signal)
      .then((respuesta) => {
        setDatos(respuesta);
        setError(null);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : t("admin.errorCarga"));
      })
      .finally(() => {
        if (!controller.signal.aborted) setPedidoRespondido(pedido);
      });
    return () => controller.abort();
  }, [q, categoria, marca, estado, conStock, page, pedido, t]);

  const alternarSeleccion = (p: ProductoProveedor) =>
    setSeleccion((prev) => {
      const nueva = new Map(prev);
      if (!nueva.delete(p.id) && nueva.size < MAX_SELECCION) nueva.set(p.id, p);
      return nueva;
    });

  const alPublicar = ({ publicados: ids, sinFoto, errores }: ResultadoImportar) => {
    if (errores.length === 0) setModal(null);
    setSeleccion((prev) => new Map([...prev].filter(([id]) => !ids.includes(id))));
    if (ids.length === 0) return;
    if (sinFoto.length > 0) mostrarToast(t("admin.proveedor.sinFoto", { count: sinFoto.length }), "error");
    mostrarToast(t("admin.proveedor.toastPublicados", { count: ids.length }), "exito");
    notificarCambioCatalogo();
    recargar();
  };

  const alCambiarPrecio = (producto: ProductoProveedor) => {
    setModal(null);
    setDatos((prev) => prev && { ...prev, data: prev.data.map((p) => (p.id === producto.id ? producto : p)) });
    notificarCambioCatalogo();
    mostrarToast(t("admin.proveedor.toastPrecio"), "exito");
  };

  const alGuardarComponente = () => {
    setModal(null);
    notificarCambioCatalogo();
    recargar();
    mostrarToast(t("admin.componenteIA.guardado"), "exito");
  };

  const alternarActivo = async (p: ProductoProveedor) => {
    if (!p.publicado) return;
    setCambiandoEstado(p.id);
    try {
      const { activo } = await cambiarEstadoProducto(p.publicado.idProducto, !p.publicado.activo);
      mostrarToast(t(activo ? "admin.toast.activado" : "admin.toast.desactivado", { nombre: p.nombre }), "exito");
      notificarCambioCatalogo();
      recargar();
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : t("admin.errorGenerico"), "error");
    } finally {
      setCambiandoEstado(null);
    }
  };

  const productos = datos?.data ?? [];
  const hayFiltros = !!(q || categoria || marca || conStock || estado !== "todos");

  return (
    <section className="w-full">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 text-3xl font-bold text-primary">{t("admin.proveedor.titulo")}</h1>
          <p className="mt-1 text-muted">{t("admin.proveedor.subtitulo")}</p>
          {sincronizacion && (
            <p className="mt-1 text-xs text-muted">
              {sincronizacion.ultimaSincronizacion
                ? t("admin.proveedor.actualizado", {
                    fecha: new Date(sincronizacion.ultimaSincronizacion).toLocaleString(i18n.resolvedLanguage),
                    count: sincronizacion.total,
                  })
                : t("admin.proveedor.nuncaActualizado")}
              {sincronizacion.consultasRestantes !== null &&
                ` · ${t("admin.proveedor.consultas", { count: sincronizacion.consultasRestantes })}`}
            </p>
          )}
        </div>
        <BotonActualizarElit estado={sincronizacion} onClick={sincronizar} />
      </header>

      {sincronizacion && !sincronizacion.configurado && (
        <p role="alert" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("admin.proveedor.sinConfigurar")}
        </p>
      )}
      {sincronizacion?.configurado && sincronizacion.ultimoError && !sincronizacion.sincronizando && (
        <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {t("admin.proveedor.errorSincronizacion")} {sincronizacion.ultimoError}
        </p>
      )}

      {/* Filtros */}
      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-line bg-surface-alt p-3 md:flex-row md:flex-wrap md:items-center">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder={t("admin.proveedor.buscar")}
          aria-label={t("admin.proveedor.buscar")}
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-light md:min-w-56"
        />
        <select
          value={categoria}
          onChange={(e) => cambiarFiltros({ categoria: e.target.value })}
          aria-label={t("buscador.categoria")}
          className={claseSelect}
        >
          <option value="">{t("buscador.todasCategorias")}</option>
          {filtros.categorias.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={marca}
          onChange={(e) => cambiarFiltros({ marca: e.target.value })}
          aria-label={t("admin.proveedor.marca")}
          className={claseSelect}
        >
          <option value="">{t("admin.proveedor.todasMarcas")}</option>
          {filtros.marcas.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <div role="group" aria-label={t("admin.estado")} className="flex rounded-lg border border-line bg-surface p-1">
          {ESTADOS.map((e) => (
            <button
              key={e}
              type="button"
              aria-pressed={estado === e}
              onClick={() => cambiarFiltros({ estado: e === "todos" ? "" : e })}
              className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                estado === e ? "bg-primary text-white" : "text-muted hover:text-ink"
              }`}
            >
              {t(`admin.proveedor.filtro.${e}`)}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={conStock}
            onChange={(e) => cambiarFiltros({ conStock: e.target.checked ? "true" : "" })}
            className="h-4 w-4 accent-primary"
          />
          {t("admin.proveedor.conStock")}
        </label>
      </div>

      {error && !cargando && (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-700">
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={recargar}
            className="cursor-pointer rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-red-100"
          >
            {t("admin.reintentar")}
          </button>
        </div>
      )}

      {!cargando && !error && productos.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-12 text-center text-muted">
          {hayFiltros ? t("admin.sinResultados") : t("admin.proveedor.vacio")}
        </p>
      )}

      {productos.length > 0 && (
        <div className={`transition-opacity ${cargando ? "pointer-events-none opacity-50" : ""}`} aria-busy={cargando}>
          <ul className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
            {productos.map((p) => (
              <FilaProveedor
                key={p.id}
                producto={p}
                seleccionado={seleccion.has(p.id)}
                seleccionLlena={seleccion.size >= MAX_SELECCION}
                ocupado={cambiandoEstado === p.id}
                onSeleccionar={() => alternarSeleccion(p)}
                onPublicar={() => setModal({ tipo: "publicar", productos: [p] })}
                onPrecio={() => setModal({ tipo: "precio", producto: p })}
                onComponente={() => setModal({ tipo: "componente", producto: p })}
                onActivo={() => alternarActivo(p)}
              />
            ))}
          </ul>

          {datos && datos.paginacion.totalPages > 1 && (
            <nav className="mt-6 flex items-center justify-center gap-3" aria-label={t("admin.paginacion")}>
              <button
                type="button"
                disabled={!datos.paginacion.hasPrev}
                onClick={() => cambiarFiltros({ page: String(page - 1) })}
                className={claseBotonPagina}
              >
                ← {t("admin.anterior")}
              </button>
              <span className="text-sm text-muted">
                {t("admin.pagina", { actual: page, total: datos.paginacion.totalPages })}
              </span>
              <button
                type="button"
                disabled={!datos.paginacion.hasNext}
                onClick={() => cambiarFiltros({ page: String(page + 1) })}
                className={claseBotonPagina}
              >
                {t("admin.siguiente")} →
              </button>
            </nav>
          )}
        </div>
      )}

      {seleccion.size > 0 && (
        <div className="sticky bottom-4 z-10 mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-lg">
          <span className="flex-1 font-semibold text-ink">
            {t("admin.proveedor.seleccionados", { count: seleccion.size })}
          </span>
          <button
            type="button"
            onClick={() => setSeleccion(new Map())}
            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-surface-alt"
          >
            {t("admin.proveedor.limpiar")}
          </button>
          <button
            type="button"
            onClick={() => setModal({ tipo: "publicar", productos: [...seleccion.values()] })}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark"
          >
            {t("admin.proveedor.publicar")}
          </button>
        </div>
      )}

      {modal?.tipo === "publicar" && (
        <PublicarProveedorModal
          productos={modal.productos}
          categorias={categoriasTienda}
          onCerrar={() => setModal(null)}
          onPublicados={alPublicar}
        />
      )}
      {modal?.tipo === "precio" && (
        <PrecioProveedorModal producto={modal.producto} onCerrar={() => setModal(null)} onGuardado={alCambiarPrecio} />
      )}
      {modal?.tipo === "componente" && (
        <ComponenteProveedorModal
          producto={modal.producto}
          onCerrar={() => setModal(null)}
          onGuardado={alGuardarComponente}
        />
      )}
    </section>
  );
}

interface FilaProps {
  producto: ProductoProveedor;
  seleccionado: boolean;
  seleccionLlena: boolean;
  ocupado: boolean;
  onSeleccionar: () => void;
  onPublicar: () => void;
  onPrecio: () => void;
  onComponente: () => void;
  onActivo: () => void;
}

const claseAccion = "cursor-pointer rounded-lg px-2 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";

function FilaProveedor({
  producto: p,
  seleccionado,
  seleccionLlena,
  ocupado,
  onSeleccionar,
  onPublicar,
  onPrecio,
  onComponente,
  onActivo,
}: FilaProps) {
  const { t } = useTranslation();
  const pub = p.publicado;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3">
      <input
        type="checkbox"
        checked={seleccionado}
        disabled={!!pub || !p.publicable || (seleccionLlena && !seleccionado)}
        onChange={onSeleccionar}
        aria-label={t("admin.proveedor.seleccionar", { nombre: p.nombre })}
        className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-30"
      />
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
        <ImagenProducto src={p.imagenUrl} loading="lazy" className="h-full w-full object-contain" />
      </div>
      <div className="min-w-0 flex-1 basis-56">
        <p className="line-clamp-2 text-sm font-semibold text-ink">
          {p.link ? (
            <a href={p.link} target="_blank" rel="noreferrer" className="hover:text-primary hover:underline">
              {p.nombre}
            </a>
          ) : (
            p.nombre
          )}
        </p>
        <p className="text-xs text-muted">{[p.marca, p.subCategoria || p.categoria, p.codigo].filter(Boolean).join(" · ")}</p>
      </div>

      <div className="w-32 text-sm">
        <p className="text-xs text-muted">{t("admin.proveedor.costo")}</p>
        <p className="font-semibold text-ink">{p.moneda === "USD" ? formatearUsd(p.costoNeto) : formatearArs(p.costoNeto)}</p>
        {p.moneda === "USD" && p.costoNetoArs !== null && <p className="text-xs text-muted">{formatearArs(p.costoNetoArs)}</p>}
      </div>
      <div className="w-16 text-sm">
        <p className="text-xs text-muted">{t("admin.col.stock")}</p>
        <p className={`font-semibold ${p.stock > 0 ? "text-ink" : "text-red-600"}`}>{p.stock}</p>
      </div>

      <div className="w-44 text-sm">
        {pub ? (
          <>
            <p className="font-semibold text-ink">{formatearArs(pub.precioFinal)}</p>
            <p className="text-xs text-muted">
              {pub.modo === "MARGEN" ? t("admin.proveedor.conMargen", { margen: pub.margen }) : t("admin.proveedor.precioFijo")}
              {!pub.activo && ` · ${t("admin.inactivo")}`}
            </p>
            {pub.componente && <p className="text-xs text-muted">{pub.componente}</p>}
            {!pub.componente && p.componente && (
              <p className="text-xs font-semibold text-amber-700">{t("admin.componenteIA.sinCargar")}</p>
            )}
            {pub.ganancia !== null && pub.ganancia < 0 && (
              <p className="text-xs font-semibold text-red-600">{t("admin.proveedor.bajoCosto")}</p>
            )}
            {!p.disponible && <p className="text-xs font-semibold text-amber-700">{t("admin.proveedor.discontinuado")}</p>}
          </>
        ) : (
          <p className="text-xs text-muted">
            {p.publicable ? t("admin.proveedor.noPublicado") : t("admin.proveedor.noPublicable")}
          </p>
        )}
      </div>

      <div className="ml-auto flex flex-wrap justify-end gap-1">
        {pub ? (
          <>
            <button type="button" onClick={onPrecio} className={`${claseAccion} text-secondary-dark hover:bg-secondary`}>
              {t("admin.proveedor.cambiarPrecio")}
            </button>
            <button type="button" onClick={onComponente} className={`${claseAccion} text-secondary-dark hover:bg-secondary`}>
              {t("admin.componenteIA.boton")}
            </button>
            <button
              type="button"
              onClick={onActivo}
              disabled={ocupado}
              className={`${claseAccion} ${pub.activo ? "text-red-600 hover:bg-red-50" : "text-green-700 hover:bg-green-50"}`}
            >
              {pub.activo ? t("admin.proveedor.dejarDeVender") : t("admin.proveedor.volverAVender")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onPublicar}
            disabled={!p.publicable}
            className={`${claseAccion} text-primary hover:bg-primary-light`}
          >
            {t("admin.proveedor.publicar")}
          </button>
        )}
      </div>
    </li>
  );
}
