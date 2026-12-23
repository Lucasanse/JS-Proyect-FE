import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { sugerirComponente, type DatosComponenteIA, type SugerenciaProducto } from "../../services/analisisIA";

interface Props {
  datos: DatosComponenteIA;
  deshabilitado?: boolean;
  onSugerencia: (componente: NonNullable<SugerenciaProducto["componente"]>) => void;
}

// Le pide a la IA la ficha técnica del producto a partir de su nombre y descripción.
// Quien lo usa decide cómo combinarla con lo ya cargado; no guarda nada.
export default function BotonComponenteIA({ datos, deshabilitado, onSugerencia }: Props) {
  const { t } = useTranslation();
  const [consultando, setConsultando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; error: boolean } | null>(null);

  // La respuesta tarda: se usa la última versión de onSugerencia, que conoce lo que se escribió mientras tanto
  const alResponder = useRef(onSugerencia);
  useEffect(() => {
    alResponder.current = onSugerencia;
  });

  const consultar = async () => {
    setConsultando(true);
    setAviso(null);
    try {
      const componente = await sugerirComponente(datos);
      if (!componente) {
        setAviso({ texto: t("admin.componenteIA.noEs"), error: true });
        return;
      }
      alResponder.current(componente);
      // La IA solo responde lo que sabe con seguridad: puede no traer nada, o faltar el consumo
      const sinDatos = componente.atributos.length === 0 && !componente.wattsRequeridos;
      if (sinDatos) setAviso({ texto: t("admin.componenteIA.sinDatos"), error: true });
      else if (componente.wattsRequeridos === null) setAviso({ texto: t("admin.componenteIA.sinConsumo"), error: true });
      else setAviso({ texto: t("admin.componenteIA.listo"), error: false });
    } catch (e) {
      setAviso({ texto: e instanceof Error ? e.message : t("admin.errorGenerico"), error: true });
    } finally {
      setConsultando(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={consultar}
        disabled={consultando || deshabilitado || !datos.nombre.trim()}
        className="cursor-pointer rounded-lg border border-primary/40 bg-primary-light/40 px-3 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
      >
        {consultando ? t("admin.componenteIA.completando") : t("admin.componenteIA.completar")}
      </button>
      {aviso && (
        <span role="status" className={`text-xs ${aviso.error ? "text-red-600" : "text-muted"}`}>
          {aviso.texto}
        </span>
      )}
    </div>
  );
}
