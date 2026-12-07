// Achica una foto antes de mandarla a analizar: las del celular pesan varios MB y para
// que la IA lea una etiqueta alcanza con 1600 px. Así se sube más rápido y no se pasa
// el límite del BE. Si el navegador no la puede leer (ej. HEIC en Chrome), va como está.

const LADO_MAXIMO = 1600;
const CALIDAD_JPEG = 0.85;

export async function reducirFoto(archivo: File): Promise<File> {
  try {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(imagen.width * escala);
    canvas.height = Math.round(imagen.height * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) return archivo;
    ctx.fillStyle = "#fff"; // fondo blanco para los PNG con transparencia
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
    imagen.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", CALIDAD_JPEG));
    if (!blob || blob.size >= archivo.size) return archivo;
    return new File([blob], `${archivo.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    return archivo;
  }
}

// Pasa un SVG a JPG (para los SVG muy pesados, por ejemplo con fotos embebidas en alta resolución).
// Se dibuja con el ancho del SVG, como máximo LADO_MAXIMO px.
export async function svgAJpg(archivo: File): Promise<File> {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const ancho = imagen.naturalWidth || LADO_MAXIMO;
    const alto = imagen.naturalHeight || Math.round(LADO_MAXIMO / 3.2);
    const escala = Math.min(1, LADO_MAXIMO / ancho);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(ancho * escala);
    canvas.height = Math.round(alto * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", CALIDAD_JPEG));
    if (!blob) throw new Error("toBlob");
    return new File([blob], `${archivo.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}
