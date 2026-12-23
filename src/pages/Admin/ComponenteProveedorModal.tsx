import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import EditorComponente from "./EditorComponente";
import { aComponenteInput, desdeSugerencia, erroresComponente, type ComponenteEditado } from "./componente";
import {
  guardarComponente,
  listarTiposComponente,
  obtenerProductoAdmin,
  type TipoComponente,
} from "../../services/adminProductos";
import type { ProductoProveedor } from "../../services/adminProveedor";

interface Props {
  producto: ProductoProveedor; // ya publicado en la tienda
  onCerrar: () => void;
  onGuardado: () => void;
}

// Cargar o cambiar los datos de componente de PC de un producto de Elit que ya está en la tienda.
// Si todavía no tiene, arranca con lo que informa Elit.
export default function ComponenteProveedorModal({ producto, onCerrar, onGuardado }: Props) {
  const { t } = useTranslation();
  const idProducto = producto.publicado?.idProducto;
  const [tipos, setTipos] = useState<TipoComponente[]>([]);
  const [valor, setValor] = useState<ComponenteEditado | null>(null); // null = cargando
  const [validado, setValidado] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (idProducto === undefined) return;
    const controller = new AbortController();
    Promise.all([listarTiposComponente(controller.signal), obtenerProductoAdmin(idProducto, controller.signal)])
      .then(([lista, enTienda]) => {
        setTipos(lista);
        setValor(desdeSugerencia(enTienda.componente ?? producto.componente));
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : t("admin.errorGenerico"));
      });
    return () => controller.abort();
  }, [idProducto, producto.componente, t]);

  const tipo = valor ? tipos.find((x) => String(x.id) === valor.idTipo) : undefined;
  const errores = valor && validado ? erroresComponente(valor, tipo, t) : {};

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valor || idProducto === undefined) return;
    setValidado(true);
    setError("");
    if (Object.keys(erroresComponente(valor, tipo, t)).length > 0) return;
    setGuardando(true);
    try {
      await guardarComponente(idProducto, aComponenteInput(valor, tipo));
      onGuardado();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.errorGenerico"));
      setGuardando(false);
    }
  };

  return (
    <Modal
      titulo={t("admin.form.componente")}
      onCerrar={onCerrar}
      bloqueado={guardando}
      ancho="lg"
      cerrarAlClicFuera={false}
    >
      <form onSubmit={guardar} noValidate className="flex min-h-0 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <p className="text-sm font-semibold text-ink">{producto.nombre}</p>
          {valor ? (
            <EditorComponente
              producto={producto}
              tipos={tipos}
              cargando={false}
              valor={valor}
              errores={errores}
              deshabilitado={guardando}
              onCambiar={(cambio) => setValor((actual) => actual && cambio(actual))}
            />
          ) : (
            !error && <p className="text-sm text-muted">{t("nav.cargando")}</p>
          )}
          {error && (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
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
            disabled={guardando || !valor}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {guardando ? t("admin.proveedor.guardando") : t("admin.form.guardarCambios")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
