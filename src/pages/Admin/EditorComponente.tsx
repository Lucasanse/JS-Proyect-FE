import { useTranslation } from "react-i18next";
import type { TipoComponente } from "../../services/adminProductos";
import type { ProductoProveedor } from "../../services/adminProveedor";
import BotonComponenteIA from "./BotonComponenteIA";
import SeccionComponente from "./SeccionComponente";
import { completarCon, type ComponenteEditado } from "./componente";
import { datosParaIA } from "./componenteProveedor";

interface Props {
  producto: ProductoProveedor;
  tipos: TipoComponente[];
  cargando: boolean;
  valor: ComponenteEditado;
  errores: Record<string, string | undefined>;
  deshabilitado?: boolean;
  // Recibe una función porque la IA puede responder después de otros cambios
  onCambiar: (cambio: (actual: ComponenteEditado) => ComponenteEditado) => void;
}

// Datos de componente de un producto de Elit: se editan a mano o se completan con IA
export default function EditorComponente({ producto, tipos, cargando, valor, errores, deshabilitado, onCambiar }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <BotonComponenteIA
        datos={datosParaIA(producto, valor)}
        deshabilitado={deshabilitado}
        onSugerencia={(s) => onCambiar((actual) => completarCon(actual, s))}
      />
      <SeccionComponente
        prefijo={`elit-${producto.id}`}
        tipos={tipos}
        cargando={cargando}
        idTipo={valor.idTipo}
        watts={valor.watts}
        valores={valor.valores}
        errores={errores}
        sugerido={false}
        ayudaConsumo={valor.wattsEstimados ? t("admin.componenteIA.consumoEstimado") : undefined}
        onTipo={(idTipo) => onCambiar((c) => ({ ...c, idTipo }))}
        onWatts={(watts) => onCambiar((c) => ({ ...c, watts, wattsEstimados: false }))}
        onValor={(id, v) => onCambiar((c) => ({ ...c, valores: { ...c.valores, [id]: v } }))}
      />
    </>
  );
}
