// ContenedorCompraUnidad.tsx
import { useTranslation } from "react-i18next";
import { BotonMercadoPago } from "./BotonMercadoPago";
import { usePago } from "./usePago";
import { urlCompraCarrito, urlCompraUnidad } from "../../services/api";

// totalVisto: el importe que el cliente tiene en pantalla. Si cambió, el BE avisa en vez de cobrar otro.
interface PropsUnidad {
  idUsuario: string | undefined;
  idProducto: number;
  cantidad: number;
  totalVisto: number;
}

export const ContenedorCompraCarrito = ({
  idUsuario,
  disabled,
  totalVisto,
}: {
  idUsuario: string | undefined;
  disabled: boolean;
  totalVisto: number;
}) => {
  const { t } = useTranslation();
  const { pagar, cargando, error } = usePago(urlCompraCarrito);

  return (
    <div className="w-full">
      <BotonMercadoPago
        onClick={() => pagar({ usuario: { id: idUsuario }, totalVisto })}
        cargando={cargando}
        texto={t("checkout.boton.confirmarPedido")}
        disabled={disabled || cargando}
      />
      <ErrorPago error={error} />
    </div>
  );
};

export const ContenedorCompraUnidad = ({
  idUsuario,
  idProducto,
  cantidad,
  totalVisto,
}: PropsUnidad) => {
  const { t } = useTranslation();
  const { pagar, cargando, error } = usePago(urlCompraUnidad);

  return (
    <div className="w-full">
      <BotonMercadoPago
        onClick={() => pagar({ usuario: { id: idUsuario }, producto: { idProducto }, cantidad, totalVisto })}
        cargando={cargando}
        texto={t("checkout.boton.comprarAhora")}
      />
      <ErrorPago error={error} />
    </div>
  );
};

function ErrorPago({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="text-primary text-sm mt-2 text-center font-medium">{error}</p>;
}
