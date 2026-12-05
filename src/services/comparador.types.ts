export interface AtributoProducto {
  nombre: string;
  valor: string;
  unidad: string | null;
  numerico: boolean;
  mejorValor: "MAYOR" | "MENOR" | null; // qué valor conviene; null: la tabla no lo destaca
}

export interface ProductoComparado {
  id: number;
  nombre: string;
  descripcion: string;
  marca: string;
  precio: number; // sin IVA
  precioFinal: number; // con IVA
  alicuotaIva: number; // 21 o 10.5
  stock: number;
  imagenUrl?: string | null;
  disponible: boolean;
  categoria: {
    id: number;
    nombre: string;
  };
  esComponentePC: boolean;
  tipoComponente: string | null;
  wattsRequeridos: number | null;
  atributos: AtributoProducto[];
}
