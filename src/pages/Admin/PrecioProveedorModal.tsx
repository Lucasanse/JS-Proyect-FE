import { useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import EditorPrecioReventa from "./EditorPrecioReventa";
import { aPrecioReventa, precioInicial } from "./precioReventa";
import { cambiarPrecioReventa, type ProductoProveedor } from "../../services/adminProveedor";

interface Props {
  producto: ProductoProveedor;
  onCerrar: () => void;
  onGuardado: (producto: ProductoProveedor) => void;
}

// Cambiar el precio de venta de un producto del proveedor que ya está en la tienda
export default function PrecioProveedorModal({ producto, onCerrar, onGuardado }: Props) {
  const { t } = useTranslation();
  const [precio, setPrecio] = useState(() => precioInicial(producto));
  const [validado, setValidado] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidado(true);
    setError("");
    const reventa = aPrecioReventa(precio);
    if (!reventa) return;
    setGuardando(true);
    try {
      onGuardado(await cambiarPrecioReventa(producto.id, reventa));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.errorGenerico"));
      setGuardando(false);
    }
  };

  return (
    <Modal titulo={t("admin.proveedor.cambiarPrecio")} onCerrar={onCerrar} bloqueado={guardando} cerrarAlClicFuera={false}>
      <form onSubmit={guardar} noValidate className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
        <p className="text-sm font-semibold text-ink">{producto.nombre}</p>
        <EditorPrecioReventa producto={producto} valor={precio} onCambiar={setPrecio} mostrarError={validado} />
        <p className="text-xs text-muted">{t(`admin.proveedor.ayudaModo.${precio.modo}`)}</p>
        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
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
            disabled={guardando}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {guardando ? t("admin.proveedor.guardando") : t("admin.proveedor.guardar")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
