import { useTranslation } from "react-i18next";

// Marca de "producto del mayorista Elit". Solo para el panel del admin: el cliente no tiene que saber
// de dónde viene el producto, así que no se usa en la tienda.
export default function InsigniaElit() {
  const { t } = useTranslation();
  return (
    <span
      title={t("admin.proveedor.insignia")}
      className="inline-block rounded bg-orange-700 px-1.5 py-px text-[11px] leading-4 font-bold text-white"
    >
      Elit
    </span>
  );
}
