import type { ReactNode } from "react";
import {
  IconoCaja,
  IconoCamion,
  IconoCpu,
  IconoEtiqueta,
  IconoHerramienta,
  IconoImagen,
  IconoRecibo,
  IconoUsuarios,
} from "./IconosAdmin";

// Funcionalidades del panel de administración. Las usan el menú (AdminLayout)
// y la página de inicio "¿Qué querés hacer?" (AdminInicio).
// Para sumar una: agregar la ruta hija de "admin" en main.tsx y una entrada acá.
// Con disponible: false se muestra como "Pronto", sin link.
export interface SeccionAdmin {
  to: string;
  tituloKey: string;
  descripcionKey: string;
  icono: ReactNode;
  disponible: boolean;
}

export const SECCIONES_ADMIN: SeccionAdmin[] = [
  {
    to: "productos",
    tituloKey: "admin.menu.productos",
    descripcionKey: "admin.inicio.productos",
    icono: <IconoCaja />,
    disponible: true,
  },
  {
    to: "proveedor",
    tituloKey: "admin.menu.proveedor",
    descripcionKey: "admin.inicio.proveedor",
    icono: <IconoCamion />,
    disponible: true,
  },
  {
    to: "carrusel",
    tituloKey: "admin.menu.carrusel",
    descripcionKey: "admin.inicio.carrusel",
    icono: <IconoImagen />,
    disponible: true,
  },
  {
    to: "armados",
    tituloKey: "admin.menu.armados",
    descripcionKey: "admin.inicio.armados",
    icono: <IconoCpu />,
    disponible: true,
  },
  {
    to: "servicio-tecnico",
    tituloKey: "admin.menu.servicioTecnico",
    descripcionKey: "admin.inicio.servicioTecnico",
    icono: <IconoHerramienta />,
    disponible: true,
  },
  {
    to: "servicios",
    tituloKey: "admin.menu.servicios",
    descripcionKey: "admin.inicio.servicios",
    icono: <IconoEtiqueta />,
    disponible: true,
  },
  {
    to: "ventas",
    tituloKey: "admin.menu.ventas",
    descripcionKey: "admin.inicio.ventas",
    icono: <IconoRecibo />,
    disponible: true,
  },
  {
    to: "usuarios",
    tituloKey: "admin.menu.usuarios",
    descripcionKey: "admin.inicio.usuarios",
    icono: <IconoUsuarios />,
    disponible: true,
  },
];
