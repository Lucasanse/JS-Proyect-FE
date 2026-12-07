import { urlAdminCarrusel, urlCarrusel } from "./api";
import { pedir } from "./adminProductos";

// Imágenes del carrusel del inicio (ver carrusel.controller.ts en el BE)
export interface Slide {
  id: number;
  imagenUrl: string;
  titulo: string | null;
  subtitulo: string | null;
  enlace: string | null; // ruta del FE (/productos?oferta=true) o URL externa
  orden: number;
  activo: boolean;
}

export type SlideInput = Pick<Slide, "imagenUrl" | "titulo" | "subtitulo" | "enlace" | "activo">;

// Público: solo las activas, en orden
export async function obtenerCarrusel(signal?: AbortSignal): Promise<Slide[]> {
  const res = await fetch(urlCarrusel, { signal });
  if (!res.ok) throw new Error(`Error ${res.status} al cargar el carrusel`);
  return res.json();
}

// Admin (incluye las ocultas)
export const listarSlidesAdmin = (signal?: AbortSignal) => pedir<Slide[]>("", { signal }, urlAdminCarrusel);

export const crearSlide = (datos: SlideInput) =>
  pedir<Slide>("", { method: "POST", body: JSON.stringify(datos) }, urlAdminCarrusel);

export const actualizarSlide = (id: number, datos: Partial<SlideInput>) =>
  pedir<Slide>(`/${id}`, { method: "PATCH", body: JSON.stringify(datos) }, urlAdminCarrusel);

export const eliminarSlide = (id: number) => pedir<void>(`/${id}`, { method: "DELETE" }, urlAdminCarrusel);

// ids: todas las imágenes, en el orden nuevo
export const ordenarSlides = (ids: number[]) =>
  pedir<Slide[]>("/orden", { method: "PUT", body: JSON.stringify({ ids }) }, urlAdminCarrusel);

// Sube el archivo al BE y devuelve la URL pública de la imagen
export async function subirImagenCarrusel(archivo: File): Promise<string> {
  const form = new FormData();
  form.append("imagen", archivo);
  const { url } = await pedir<{ url: string }>("/imagen", { method: "POST", body: form }, urlAdminCarrusel);
  return url;
}
