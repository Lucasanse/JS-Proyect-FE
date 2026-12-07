import { useTranslation } from "react-i18next";

// Badge "15% OFF" de un producto en oferta
export default function BadgeOferta({ porcentaje, className = "" }: { porcentaje: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center rounded-full bg-primary px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-white shadow-sm ${className}`}
    >
      {t("oferta.badge", { porcentaje })}
    </span>
  );
}
