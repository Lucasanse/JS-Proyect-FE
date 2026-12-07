import { useState } from "react";
import { useTranslation } from "react-i18next";
import VisorImagen from "../VisorImagen/VisorImagen";
import { ImagenProducto } from "./ImagenProducto";

interface Props {
  src: string | null | undefined;
  alt: string;
  className?: string; // de la imagen
}

// Imagen de producto que al hacer clic se abre en el visor (pantalla completa, con zoom).
// Sin imagen muestra el placeholder y no se puede ampliar.
export function ImagenAmpliable({ src, alt, className }: Props) {
  const { t } = useTranslation();
  const [abierto, setAbierto] = useState(false);

  if (!src) return <ImagenProducto src={src} alt={alt} className={className} />;

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label={t("visor.ampliar")}
        title={t("visor.ampliar")}
        className="group relative flex h-full w-full cursor-zoom-in items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ImagenProducto src={src} alt={alt} className={className} />
        <span className="absolute right-2 bottom-2 flex h-9 w-9 items-center justify-center rounded-full bg-ink/70 text-white opacity-70 shadow transition-opacity group-hover:opacity-100">
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <circle cx="11" cy="11" r="6" />
            <path d="m20 20-4.3-4.3M11 8v6M8 11h6" />
          </svg>
        </span>
      </button>
      {abierto && <VisorImagen src={src} alt={alt} onCerrar={() => setAbierto(false)} />}
    </>
  );
}
