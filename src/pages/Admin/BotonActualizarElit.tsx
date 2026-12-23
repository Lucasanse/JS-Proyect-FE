import { useTranslation } from "react-i18next";
import type { EstadoProveedor } from "../../services/adminProveedor";
import { useSincronizacionElit } from "../../hooks/useSincronizacionElit";

interface Props {
  estado: EstadoProveedor | null;
  onClick: () => void;
}

export default function BotonActualizarElit({ estado, onClick }: Props) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!estado?.configurado || estado.sincronizando}
      title={estado && !estado.configurado ? t("admin.proveedor.sinConfigurar") : undefined}
      className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2.5 font-semibold text-ink transition-colors hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-50"
    >
      {estado?.sincronizando ? t("admin.proveedor.actualizando") : t("admin.proveedor.actualizar")}
    </button>
  );
}

// Para la sección Catálogo, con el filtro "Elit": botón y cuándo fue la última actualización
export function ActualizarElitEnCatalogo({ onActualizado }: { onActualizado: () => void }) {
  const { t, i18n } = useTranslation();
  const { estado, sincronizar } = useSincronizacionElit(onActualizado);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {estado?.ultimaSincronizacion && (
        <span className="text-xs text-muted">
          {t("admin.proveedor.ultimaVez", {
            fecha: new Date(estado.ultimaSincronizacion).toLocaleString(i18n.resolvedLanguage),
          })}
        </span>
      )}
      <BotonActualizarElit estado={estado} onClick={sincronizar} />
    </div>
  );
}
