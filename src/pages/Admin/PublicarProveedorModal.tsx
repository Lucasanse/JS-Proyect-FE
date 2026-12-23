import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import { ImagenProducto } from "../../components/ImagenProducto/ImagenProducto";
import Desplegable from "./Desplegable";
import EditorComponente from "./EditorComponente";
import EditorPrecioReventa from "./EditorPrecioReventa";
import {
  aComponenteInput,
  cantidadCargada,
  completarCon,
  desdeSugerencia,
  erroresComponente,
  estaIncompleto,
  type ComponenteEditado,
} from "./componente";
import { datosParaIA } from "./componenteProveedor";
import { claseInput, sinFlechas } from "./estilosForm";
import { MARGEN_INICIAL, aPrecioReventa, precioInicial, type PrecioEditado } from "./precioReventa";
import { listarTiposComponente, type TipoComponente } from "../../services/adminProductos";
import { importarProductos, type ProductoProveedor, type ResultadoImportar } from "../../services/adminProveedor";
import { sugerirComponente } from "../../services/analisisIA";
import type { Categoria } from "../../services/productos";

interface Props {
  productos: ProductoProveedor[];
  categorias: Categoria[];
  onCerrar: () => void;
  // Si alguno falló, el modal sigue abierto con los que faltan
  onPublicados: (resultado: ResultadoImportar) => void;
}

interface Fila {
  producto: ProductoProveedor;
  idCategoria: string;
  precio: PrecioEditado;
  componente: ComponenteEditado;
  componenteAbierto: boolean;
  error?: string;
}

// Publicar en la tienda los productos elegidos: categoría, precio de venta y datos de componente de cada uno
export default function PublicarProveedorModal({ productos, categorias, onCerrar, onPublicados }: Props) {
  const { t } = useTranslation();
  const [filas, setFilas] = useState<Fila[]>(() =>
    productos.map((producto) => ({
      producto,
      idCategoria: String(producto.idCategoriaSugerida ?? ""),
      precio: precioInicial(producto),
      componente: desdeSugerencia(producto.componente),
      componenteAbierto: false,
    })),
  );
  const [tipos, setTipos] = useState<TipoComponente[] | null>(null); // null = cargando
  const [margenTodos, setMargenTodos] = useState(MARGEN_INICIAL);
  const [validado, setValidado] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [progresoIA, setProgresoIA] = useState<{ hechos: number; total: number } | null>(null);
  const cerrado = useRef(false);

  useEffect(() => {
    cerrado.current = false;
    const controller = new AbortController();
    listarTiposComponente(controller.signal)
      .then(setTipos)
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : t("admin.errorGenerico"));
      });
    return () => {
      cerrado.current = true;
      controller.abort();
    };
  }, [t]);

  const tipoDe = (c: ComponenteEditado) => tipos?.find((x) => String(x.id) === c.idTipo);

  const cambiar = (id: number, datos: Partial<Fila>) =>
    setFilas((prev) => prev.map((f) => (f.producto.id === id ? { ...f, ...datos } : f)));

  const cambiarComponente = (id: number, cambio: (actual: ComponenteEditado) => ComponenteEditado) =>
    setFilas((prev) => prev.map((f) => (f.producto.id === id ? { ...f, componente: cambio(f.componente) } : f)));

  const aplicarMargen = (margen: string) => {
    setMargenTodos(margen);
    setFilas((prev) => prev.map((f) => ({ ...f, precio: { ...f.precio, modo: "MARGEN", margen } })));
  };

  const incompletas = filas.filter((f) => estaIncompleto(f.componente, tipoDe(f.componente)));

  // De a uno, para no pasar el límite de la IA. Si se llega al límite, lo ya completado queda.
  const completarTodos = async () => {
    setError("");
    try {
      for (const [i, f] of incompletas.entries()) {
        if (cerrado.current) return;
        setProgresoIA({ hechos: i, total: incompletas.length });
        const sugerencia = await sugerirComponente(datosParaIA(f.producto, f.componente));
        if (sugerencia) cambiarComponente(f.producto.id, (actual) => completarCon(actual, sugerencia));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("admin.errorGenerico"));
    } finally {
      setProgresoIA(null);
    }
  };

  const publicar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipos) return;
    setValidado(true);
    setError("");
    const conError = new Set(
      filas
        .filter((f) => Object.keys(erroresComponente(f.componente, tipoDe(f.componente), t)).length > 0)
        .map((f) => f.producto.id),
    );
    const pedido = filas.flatMap((f) => {
      const precio = aPrecioReventa(f.precio);
      if (!precio || !f.idCategoria || conError.has(f.producto.id)) return [];
      const componente = aComponenteInput(f.componente, tipoDe(f.componente));
      return [{ id: f.producto.id, idCategoria: Number(f.idCategoria), componente, ...precio }];
    });
    if (pedido.length < filas.length) {
      // Se abren los que tienen un error adentro, para que se vea
      setFilas((prev) => prev.map((f) => (conError.has(f.producto.id) ? { ...f, componenteAbierto: true } : f)));
      setError(t("admin.proveedor.faltanDatos"));
      return;
    }

    setGuardando(true);
    try {
      const resultado = await importarProductos(pedido);
      const { errores } = resultado;
      const porId = new Map(errores.map((x) => [x.id, x.error]));
      setFilas((prev) =>
        prev.filter((f) => porId.has(f.producto.id)).map((f) => ({ ...f, error: porId.get(f.producto.id) })),
      );
      if (errores.length > 0) setError(t("admin.proveedor.algunosFallaron", { count: errores.length }));
      onPublicados(resultado);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.errorGenerico"));
    } finally {
      setGuardando(false);
    }
  };

  // Qué se muestra al lado de "Componente de PC" con la sección cerrada
  const resumenComponente = (c: ComponenteEditado) => {
    const tipo = tipoDe(c);
    if (!tipo) return `· ${t("admin.form.noEsComponente")}`;
    const datos = t("admin.componenteIA.cargados", { cargados: cantidadCargada(c, tipo), total: tipo.atributos.length });
    return `· ${tipo.nombre} · ${c.watts.trim() ? datos : t("admin.componenteIA.faltaConsumo")}`;
  };

  return (
    <Modal
      titulo={t("admin.proveedor.publicarTitulo", { count: filas.length })}
      onCerrar={onCerrar}
      bloqueado={guardando}
      ancho="lg"
      cerrarAlClicFuera={false}
    >
      <form onSubmit={publicar} noValidate className="flex min-h-0 flex-col">
        {(filas.length > 1 || progresoIA) && (
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface-alt px-5 py-3">
            <label htmlFor="margen-todos" className="text-sm font-medium text-ink">
              {t("admin.proveedor.margenTodos")}
            </label>
            <div className="relative w-28">
              <input
                id="margen-todos"
                data-autofocus
                type="number"
                inputMode="decimal"
                min={0}
                max={1000}
                step="any"
                value={margenTodos}
                onChange={(e) => aplicarMargen(e.target.value)}
                className={`${claseInput()} ${sinFlechas} pr-7`}
              />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-muted">%</span>
            </div>
            {(incompletas.length > 0 || progresoIA) && (
              <button
                type="button"
                onClick={completarTodos}
                disabled={!!progresoIA || guardando}
                className="ml-auto cursor-pointer rounded-lg border border-primary/40 bg-surface px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60"
              >
                {progresoIA
                  ? t("admin.componenteIA.progreso", { actual: progresoIA.hechos + 1, total: progresoIA.total })
                  : t("admin.componenteIA.completarTodos", { count: incompletas.length })}
              </button>
            )}
          </div>
        )}

        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
          {filas.map(({ producto: p, idCategoria, precio, componente, componenteAbierto, error: errorFila }) => {
            const faltaCategoria = validado && !idCategoria;
            return (
              <li key={p.id} className="flex gap-3 py-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
                  <ImagenProducto src={p.imagenUrl} loading="lazy" className="h-full w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm font-semibold text-ink">{p.nombre}</p>
                  <select
                    value={idCategoria}
                    onChange={(e) => cambiar(p.id, { idCategoria: e.target.value })}
                    aria-label={t("admin.proveedor.categoriaTienda")}
                    aria-invalid={faltaCategoria}
                    className={`${claseInput(faltaCategoria ? "error" : undefined)} text-sm`}
                  >
                    <option value="">{t("admin.proveedor.elegiCategoria", { categoria: p.subCategoria || p.categoria })}</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                  <EditorPrecioReventa
                    producto={p}
                    valor={precio}
                    onCambiar={(nuevo) => cambiar(p.id, { precio: nuevo })}
                    mostrarError={validado}
                  />
                  <Desplegable
                    titulo={t("admin.form.componente")}
                    detalle={tipos ? resumenComponente(componente) : `· ${t("nav.cargando")}`}
                    abierto={componenteAbierto}
                    onCambiar={(abierto) => cambiar(p.id, { componenteAbierto: abierto })}
                  >
                    {/* Con muchos productos, los campos se crean recién al abrir la sección */}
                    {componenteAbierto && (
                      <EditorComponente
                        producto={p}
                        tipos={tipos ?? []}
                        cargando={!tipos}
                        valor={componente}
                        errores={validado ? erroresComponente(componente, tipoDe(componente), t) : {}}
                        deshabilitado={!!progresoIA || guardando}
                        onCambiar={(cambio) => cambiarComponente(p.id, cambio)}
                      />
                    )}
                  </Desplegable>
                  {errorFila && <p className="text-sm text-red-600">{errorFila}</p>}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-line px-5 py-4">
          {error && (
            <p role="alert" className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={onCerrar}
              disabled={guardando}
              className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 font-semibold text-ink hover:bg-line disabled:opacity-50"
            >
              {t("admin.cancelar")}
            </button>
            <button
              type="submit"
              disabled={guardando || !tipos || !!progresoIA}
              className="cursor-pointer rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
            >
              {guardando ? t("admin.proveedor.publicando") : t("admin.proveedor.publicar")}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
