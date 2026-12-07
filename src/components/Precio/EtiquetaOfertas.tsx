import { useTranslation } from "react-i18next";

// "2 en oferta": en la cabecera de un armado, para ver de un vistazo cuáles tienen piezas en oferta
export default function EtiquetaOfertas({ cantidad, className = "" }: { cantidad: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white shadow-sm ${className}`}
    >
      <span aria-hidden="true">%</span>
      {t("armarPc.ofertas", { count: cantidad })}
    </span>
  );
}
