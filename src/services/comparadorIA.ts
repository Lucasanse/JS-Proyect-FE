import { BASE_URL } from "./api";

// Comparación de dos productos escrita por la IA (ver comparadorIA.controller.ts en el BE).
// El BE la guarda: si alguien ya comparó el mismo par, responde sin volver a llamar a la IA.

export interface ComparacionIA {
  resumen: string;
  opciones: { idProducto: number; texto: string }[]; // para quién conviene cada producto
}

// Un 429 con codigo "LIMITE_COMPARACIONES" es el límite propio por persona;
// un 429 sin ese código es que la IA se quedó sin cupo (le pasa a todos).
export class ComparacionIAError extends Error {
  status: number;
  codigo?: string;
  constructor(status: number, message: string, codigo?: string) {
    super(message);
    this.status = status;
    this.codigo = codigo;
  }
}

export async function compararConIA(
  ids: [number, number],
  idioma: string,
  signal?: AbortSignal,
): Promise<ComparacionIA> {
  const res = await fetch(`${BASE_URL}/api/comparador/ia`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, idioma }),
    signal,
  });
  const data = await res.json().catch((e) => {
    if (signal?.aborted) throw e;
    return {};
  });
  if (!res.ok) throw new ComparacionIAError(res.status, data.error || `Error ${res.status}`, data.codigo);
  return data;
}
