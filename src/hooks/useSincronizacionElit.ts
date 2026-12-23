import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../components/Toast/toastContext";
import { obtenerEstadoProveedor, sincronizarProveedor, type EstadoProveedor } from "../services/adminProveedor";
import { notificarCambioCatalogo } from "../services/catalogoEventos";

const CADA_CUANTO_CONSULTAR_MS = 2000;

// Estado de la sincronización con el mayorista Elit y función para actualizarlo a mano.
// Mientras hay una en curso se consulta cada 2 segundos; al terminar se avisa y se llama a alActualizar.
export function useSincronizacionElit(alActualizar: () => void) {
  const { t } = useTranslation();
  const { mostrarToast } = useToast();
  const [estado, setEstado] = useState<EstadoProveedor | null>(null);
  const [pedidos, setPedidos] = useState(0); // cuántas veces se pidió actualizar desde esta pantalla

  // Se usa siempre la última versión, sin reiniciar la consulta en cada render
  const alTerminar = useRef<(e: EstadoProveedor) => void>(() => {});
  useEffect(() => {
    alTerminar.current = (e) => {
      alActualizar();
      notificarCambioCatalogo();
      if (e.ultimoError) mostrarToast(`${t("admin.proveedor.errorSincronizacion")} ${e.ultimoError}`, "error");
      else mostrarToast(t("admin.proveedor.toastActualizado"), "exito");
    };
  });

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const consultar = async (esperando: boolean) => {
      try {
        const nuevo = await obtenerEstadoProveedor(controller.signal);
        setEstado(nuevo);
        if (nuevo.sincronizando) timer = setTimeout(() => void consultar(true), CADA_CUANTO_CONSULTAR_MS);
        else if (esperando) alTerminar.current(nuevo);
      } catch {
        if (!controller.signal.aborted && esperando) {
          timer = setTimeout(() => void consultar(true), CADA_CUANTO_CONSULTAR_MS);
        }
      }
    };
    void consultar(pedidos > 0);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [pedidos]);

  const sincronizar = async () => {
    try {
      setEstado(await sincronizarProveedor());
      setPedidos((n) => n + 1);
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : t("admin.errorGenerico"), "error");
    }
  };

  return { estado, sincronizar };
}
