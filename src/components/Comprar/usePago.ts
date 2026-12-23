import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../Toast/toastContext";
import { notificarCambioCatalogo } from "../../services/catalogoEventos";

// Motivos por los que el BE no deja pagar (409): se controlan justo antes de ir a Mercado Pago
const AVISOS: Record<string, string> = {
  SIN_STOCK: "checkout.errores.sinStock",
  PRECIO_CAMBIO: "checkout.errores.precioCambio",
};

// Pide el link de pago y lleva al cliente a Mercado Pago
export function usePago(url: string) {
  const { t } = useTranslation();
  const { mostrarToast } = useToast();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pagar = async (datos: object) => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await respuesta.json().catch(() => ({}));

      const aviso = respuesta.status === 409 ? AVISOS[data.codigo] : undefined;
      if (aviso) {
        // Va también en un toast: al recargar los datos, este botón puede desaparecer (ej. quedó sin stock)
        setError(t(aviso));
        mostrarToast(t(aviso), "error");
        notificarCambioCatalogo(); // el carrito y el detalle vuelven a pedir stock y precios
        return;
      }
      if (!respuesta.ok || !data.urlPago) throw new Error(data.error ?? "errorLinkPago");
      window.location.href = data.urlPago;
    } catch (err) {
      console.error("Error en la compra:", err);
      setError(t("checkout.errores.falloIniciar"));
    } finally {
      setCargando(false);
    }
  };

  return { pagar, cargando, error };
}
