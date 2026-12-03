import { useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import IconoArmado from "../../components/IconoArmado/IconoArmado";
import { ApiError } from "../../services/adminProductos";
import { ICONOS_ARMADO } from "../../services/armador";
import type { TextosArmadoInput } from "../../services/armadosRecomendados";
import Campo from "./Campo";
import { claseInput } from "./estilosForm";

interface Props {
  titulo: string;
  inicial: TextosArmadoInput;
  // Muestra el campo "visible en la guía" (al editar se cambia desde la lista)
  conVisible?: boolean;
  onCerrar: () => void;
  onGuardar: (textos: TextosArmadoInput) => Promise<void>;
}

// Nombre, descripción (español e inglés) e ícono de un armado recomendado.
// Lo usan el panel de admin del armador (al crearlo) y /admin/armados (al editar los textos).
export default function FormArmadoRecomendado({ titulo, inicial, conVisible, onCerrar, onGuardar }: Props) {
  const { t } = useTranslation();
  const [datos, setDatos] = useState(inicial);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cambiar = <K extends keyof TextosArmadoInput>(campo: K, valor: TextosArmadoInput[K]) =>
    setDatos((d) => ({ ...d, [campo]: valor }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const faltan: Record<string, string> = {};
    if (!datos.nombre.trim()) faltan.nombre = t("admin.armados.form.obligatorio");
    if (!datos.descripcion.trim()) faltan.descripcion = t("admin.armados.form.obligatorio");
    setErrores(faltan);
    if (Object.keys(faltan).length > 0) return;

    setError("");
    setGuardando(true);
    try {
      await onGuardar(datos);
    } catch (err) {
      if (err instanceof ApiError && err.detalles.length > 0) {
        setErrores(Object.fromEntries(err.detalles.map((d) => [String(d.path[0]), d.message])));
      } else {
        setError(err instanceof Error ? err.message : t("admin.errorGenerico"));
      }
      setGuardando(false);
    }
  };

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} bloqueado={guardando} ancho="lg" cerrarAlClicFuera={false}>
      <form onSubmit={enviar} className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="armado-nombre" label={t("admin.armados.form.nombre")} error={errores.nombre} requerido>
            <input
              id="armado-nombre"
              data-autofocus
              maxLength={80}
              value={datos.nombre}
              onChange={(e) => cambiar("nombre", e.target.value)}
              placeholder={t("admin.armados.form.nombrePlaceholder")}
              className={claseInput(errores.nombre)}
            />
          </Campo>
          <Campo id="armado-nombre-en" label={t("admin.armados.form.nombreEN")} error={errores.nombreEN} ayuda={t("admin.armados.form.ayudaEN")}>
            <input
              id="armado-nombre-en"
              maxLength={80}
              value={datos.nombreEN}
              onChange={(e) => cambiar("nombreEN", e.target.value)}
              placeholder="Office"
              className={claseInput(errores.nombreEN)}
            />
          </Campo>
        </div>
        <Campo id="armado-descripcion" label={t("admin.armados.form.descripcion")} error={errores.descripcion} requerido ayuda={t("admin.armados.form.ayudaDescripcion")}>
          <textarea
            id="armado-descripcion"
            rows={2}
            maxLength={400}
            value={datos.descripcion}
            onChange={(e) => cambiar("descripcion", e.target.value)}
            className={claseInput(errores.descripcion)}
          />
        </Campo>
        <Campo id="armado-descripcion-en" label={t("admin.armados.form.descripcionEN")} error={errores.descripcionEN}>
          <textarea
            id="armado-descripcion-en"
            rows={2}
            maxLength={400}
            value={datos.descripcionEN}
            onChange={(e) => cambiar("descripcionEN", e.target.value)}
            className={claseInput(errores.descripcionEN)}
          />
        </Campo>

        <fieldset>
          <legend className="mb-1 block text-sm font-medium text-ink">{t("admin.armados.form.icono")}</legend>
          <div className="flex flex-wrap gap-2">
            {ICONOS_ARMADO.map((icono) => (
              <label
                key={icono}
                title={t(`admin.armados.iconos.${icono}`)}
                className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 text-2xl transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-light ${
                  datos.icono === icono ? "border-primary bg-primary-light text-primary" : "border-line text-muted hover:border-primary/50"
                }`}
              >
                <input
                  type="radio"
                  name="armado-icono"
                  value={icono}
                  checked={datos.icono === icono}
                  onChange={() => cambiar("icono", icono)}
                  className="sr-only"
                />
                <IconoArmado icono={icono} />
                <span className="sr-only">{t(`admin.armados.iconos.${icono}`)}</span>
              </label>
            ))}
          </div>
          {errores.icono && <p className="mt-1 text-xs text-red-600">{errores.icono}</p>}
        </fieldset>

        {conVisible && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={datos.activo} onChange={(e) => cambiar("activo", e.target.checked)} className="h-4 w-4 accent-primary" />
            {t("admin.armados.form.visible")}
          </label>
        )}

        {(error || errores.seleccion) && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error || errores.seleccion}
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
            {guardando ? t("admin.oferta.guardando") : t("admin.oferta.guardar")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
