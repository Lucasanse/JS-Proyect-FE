import { useTranslation } from "react-i18next";

// Logo de "Nuevo ingreso" (lo marca el admin en cada producto)
export default function BadgeNuevo({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-white uppercase shadow-sm ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-3 w-3">
        <path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z" />
      </svg>
      {t("card.nuevoIngreso")}
    </span>
  );
}
