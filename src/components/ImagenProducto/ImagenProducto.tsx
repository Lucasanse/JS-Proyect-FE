import type { ImgHTMLAttributes } from "react";

// Placeholder local (public/sin-imagen.svg): no depende de internet
const SIN_IMAGEN = "/sin-imagen.svg";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  src: string | null | undefined;
};

// Imagen de un producto. Si no tiene imagen, o si no se puede cargar, muestra el placeholder.
// Las imagenes del catalogo vienen del BE como /uploads/imagenes/... (Vite las reenvia al BE).
export function ImagenProducto({ src, alt = "", ...props }: Props) {
  return (
    <img
      {...props}
      src={src || SIN_IMAGEN}
      alt={alt}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith(SIN_IMAGEN)) img.src = SIN_IMAGEN;
      }}
    />
  );
}
